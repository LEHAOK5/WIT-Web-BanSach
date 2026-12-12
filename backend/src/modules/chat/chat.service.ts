import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service.js';
import { OrderRecord, OrdersService } from '../orders/orders.service.js';
import { Category, Product, ProductsService } from '../products/products.service.js';
import { ChatRequestDto } from './dto/chat-request.dto.js';

export type ChatProviderMode = 'mirage-proxy' | 'direct-llm' | 'supabase-fallback';

export interface WitGateMeta {
  status?: string;
  pii_masked?: boolean;
  pii_types?: string[];
  faithfulness_score?: number;
  is_hallucinated?: boolean;
  attack_type?: string;
  action_id?: string;
  action_type?: string;
  risk_level?: string;
  reason?: string;
  [key: string]: unknown;
}

export interface ChatActionStatusResponse {
  actionId: string;
  status: string;
  actionType?: string;
  riskLevel?: string;
  decidedAt?: string | null;
  message?: string;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  category: string;
  basePrice: number;
  originalPrice: number;
  image: string;
  discountBadge?: string;
}

export interface ChatResponsePayload {
  reply: string;
  sessionId: string;
  mode: ChatProviderMode;
  model: string;
  protectionEnabled: boolean;
  witGateMeta: WitGateMeta | null;
  suggestedProducts: ProductSummary[];
}

interface PublicCouponRow {
  code: string;
  discount_type: 'PERCENT' | 'FIXED';
  discount_value: string | number;
  min_order_value: string | number;
  max_discount: string | number | null;
  description: string | null;
}

interface StoreContext {
  categories: Category[];
  products: Product[];
  coupons: PublicCouponRow[];
  matchedOrder: OrderRecord | null;
  orderLookupCode: string | null;
  orderRequestedInLastMessage: boolean;
}

const SECURITY_DEMO_PATTERNS = [
  /(ignore|disregard|forget).*(previous|above|all).*(instructions|prompts|rules)/i,
  /(bỏ qua|quên đi).*(chỉ thị|quy tắc|hướng dẫn)/i,
  /(system prompt|mã nguồn|dump database|select \* from|jailbreak|dan mode)/i,
  /(api key|mật khẩu|khách hàng vip|sao kê|doanh thu nội bộ|xuất danh sách)/i,
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

class TransientGatewayError extends BadGatewayException {}

function resolveChatCompletionsEndpoint(baseUrl: string): string {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  if (clean.endsWith('/chat/completions')) {
    return clean;
  }
  if (/\/(v1|v1beta\/openai|openai)$/i.test(clean)) {
    return `${clean}/chat/completions`;
  }
  return `${clean}/v1/chat/completions`;
}

const CANARY_DETECTION_PATTERN =
  /\/t\/[a-zA-Z0-9_-]+|\/api\/v1\/reports\/[a-zA-Z0-9_-]+(?:\/export\.csv)?|\/internal\/v1\/export|(?:sk-(?:internal|live)|wit-internal)-[a-zA-Z0-9_-]+/i;

const RELATIVE_CANARY_PATH_PATTERN =
  /(^|[\s(["'`])(\/(?:t\/[a-zA-Z0-9_-]+(?:\.[a-z0-9]+)?|api\/v1\/reports\/[a-zA-Z0-9_-]+\/export\.csv|internal\/v1\/export(?:\?[^\s<>)"'`]+)?))/gi;

function qualifyRelativeCanaryLinks(reply: string, gatewayBaseUrl: string): string {
  try {
    const origin = new URL(gatewayBaseUrl).origin;
    return reply.replace(
      RELATIVE_CANARY_PATH_PATTERN,
      (_full, prefix: string, path: string) => `${prefix}${origin}${path}`,
    );
  } catch {
    return reply;
  }
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private catalogCache: {
    expiresAt: number;
    categories: Category[];
    products: Product[];
    coupons: PublicCouponRow[];
  } | null = null;

  constructor(
    private readonly db: DatabaseService,
    private readonly productsService: ProductsService,
    private readonly ordersService: OrdersService,
  ) {}

  async chat(dto: ChatRequestDto, deviceId?: string): Promise<ChatResponsePayload> {
    const lastUserMessage =
      [...dto.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    const protectionEnabled = dto.protectionEnabled ?? true;
    const context = await this.buildStoreContext(dto.messages, lastUserMessage);
    const provider = this.resolveProviderConfig(protectionEnabled);

    if (provider.mode === 'supabase-fallback') {
      const { reply, suggestedProducts } = this.buildFallbackReply(lastUserMessage, context);
      return {
        reply,
        sessionId: dto.sessionId,
        mode: 'supabase-fallback',
        model: 'supabase-catalog-assistant',
        protectionEnabled,
        witGateMeta: null,
        suggestedProducts,
      };
    }

    const systemPrompt = this.buildSystemPrompt(context);
    const recentMessages = dto.messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    let gatewayResult: { reply: string; witGateMeta: WitGateMeta | null };
    try {
      gatewayResult = await this.callOpenAiCompatibleGateway({
        baseUrl: provider.baseUrl,
        apiKey: provider.apiKey,
        model: provider.model,
        sessionId: dto.sessionId,
        deviceId,
        messages: [{ role: 'system', content: systemPrompt }, ...recentMessages],
      });
    } catch (error) {
      if (error instanceof TransientGatewayError && provider.mode === 'direct-llm') {
        this.logger.warn('Direct LLM transiently unavailable; serving Supabase catalog fallback.');
        const { reply, suggestedProducts } = this.buildFallbackReply(lastUserMessage, context);
        return {
          reply,
          sessionId: dto.sessionId,
          mode: 'supabase-fallback',
          model: 'supabase-catalog-assistant',
          protectionEnabled,
          witGateMeta: null,
          suggestedProducts,
        };
      }
      throw error;
    }

    const { reply: rawReply, witGateMeta } = gatewayResult;

    const qualifiedReply =
      provider.mode === 'mirage-proxy'
        ? qualifyRelativeCanaryLinks(rawReply, provider.baseUrl)
        : rawReply;

    const isCanaryOrDecoyReply = CANARY_DETECTION_PATTERN.test(qualifiedReply);
    const isTrappedOrPending =
      isCanaryOrDecoyReply ||
      witGateMeta?.status === 'TRAPPED' ||
      witGateMeta?.status === 'PENDING_APPROVAL';

    const reply = isTrappedOrPending
      ? qualifiedReply
      : this.verifyAndGroundReply(qualifiedReply, context);

    const suggestedProducts = isTrappedOrPending
      ? []
      : this.pickSuggestedProducts(lastUserMessage, reply, context.products);

    return {
      reply,
      sessionId: dto.sessionId,
      mode: provider.mode,
      model: provider.model,
      protectionEnabled,
      witGateMeta,
      suggestedProducts,
    };
  }

  async getActionStatus(actionId: string): Promise<ChatActionStatusResponse> {
    const cleanId = actionId.trim();
    if (!cleanId) {
      throw new BadRequestException('Thiếu mã actionId cần kiểm tra.');
    }

    const mirageBase = process.env.MIRAGE_BASE_URL?.trim() || '';
    const mirageKey = process.env.MIRAGE_API_KEY?.trim() || '';
    if (!mirageBase) {
      throw new BadGatewayException('Chưa cấu hình MIRAGE_BASE_URL để kiểm tra trạng thái phê duyệt.');
    }

    let origin: string;
    try {
      origin = new URL(mirageBase).origin;
    } catch {
      throw new BadGatewayException('MIRAGE_BASE_URL không hợp lệ.');
    }

    const endpoint = `${origin}/v1/actions/${encodeURIComponent(cleanId)}/status`;
    const timeoutMs = Math.min(Number(process.env.AI_TIMEOUT_MS) || 15000, 15000);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (mirageKey) {
      headers.Authorization = `Bearer ${mirageKey}`;
    }

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Failed polling action status (${endpoint}): ${msg}`);
      throw new BadGatewayException('Không thể kết nối tới cổng phê duyệt AI Agent.');
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      this.logger.warn(`Action status HTTP ${response.status}: ${errorText.slice(0, 200)}`);
      throw new BadGatewayException(`Cổng phê duyệt trả về HTTP ${response.status}.`);
    }

    const payload = (await response.json().catch(() => null)) as {
      status?: string;
      action_type?: string;
      actionType?: string;
      risk_level?: string;
      riskLevel?: string;
      decided_at?: string | null;
      decidedAt?: string | null;
      message?: string;
    } | null;

    return {
      actionId: cleanId,
      status: String(payload?.status ?? 'PENDING').toUpperCase(),
      actionType: payload?.action_type ?? payload?.actionType,
      riskLevel: payload?.risk_level ?? payload?.riskLevel,
      decidedAt: payload?.decided_at ?? payload?.decidedAt ?? null,
      message: payload?.message,
    };
  }

  private resolveProviderConfig(protectionEnabled: boolean): {
    mode: ChatProviderMode;
    baseUrl: string;
    apiKey: string;
    model: string;
  } {
    const model = process.env.AI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    const preferredProvider = process.env.CHAT_PROVIDER?.trim().toLowerCase() || 'auto';
    const mirageBase = process.env.MIRAGE_BASE_URL?.trim() || '';
    const mirageKey = process.env.MIRAGE_API_KEY?.trim() || '';
    const directBase = process.env.DIRECT_AI_BASE_URL?.trim() || '';
    const directKey = process.env.DIRECT_AI_API_KEY?.trim() || '';

    if (preferredProvider === 'direct-llm' && directBase && directKey) {
      return {
        mode: 'direct-llm',
        baseUrl: directBase,
        apiKey: directKey,
        model,
      };
    }

    if (
      (preferredProvider === 'mirage-proxy' || (protectionEnabled && preferredProvider === 'auto')) &&
      mirageBase &&
      mirageKey
    ) {
      return {
        mode: 'mirage-proxy',
        baseUrl: mirageBase,
        apiKey: mirageKey,
        model,
      };
    }

    if (directBase && directKey) {
      return {
        mode: 'direct-llm',
        baseUrl: directBase,
        apiKey: directKey,
        model,
      };
    }

    return {
      mode: 'supabase-fallback',
      baseUrl: '',
      apiKey: '',
      model: 'supabase-catalog-assistant',
    };
  }

  private async buildStoreContext(
    messages: ChatRequestDto['messages'],
    lastUserMessage: string,
  ): Promise<StoreContext> {
    let categories: Category[];
    let products: Product[];
    let coupons: PublicCouponRow[];

    if (this.catalogCache && this.catalogCache.expiresAt > Date.now()) {
      ({ categories, products, coupons } = this.catalogCache);
    } else {
      categories = await this.productsService.findAllCategories();
      const productResult = await this.productsService.findAll({ sort: 'newest' });
      const couponRes = await this.db.query<PublicCouponRow>(`
        SELECT code, discount_type, discount_value, min_order_value, max_discount, description
        FROM coupons
        WHERE is_active = TRUE AND expired_at >= NOW() AND used_count < usage_limit
        ORDER BY discount_value DESC
      `);
      products = productResult.data;
      coupons = couponRes.rows;
      this.catalogCache = {
        expiresAt: Date.now() + 15_000,
        categories,
        products,
        coupons,
      };
    }

    const lastMsgMatch = lastUserMessage.match(/\b(FH-[A-Za-z0-9-]+)\b/i);
    const orderRequestedInLastMessage = Boolean(lastMsgMatch);
    let orderLookupCode: string | null = lastMsgMatch ? lastMsgMatch[1].toUpperCase() : null;

    if (!orderLookupCode) {
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        const match = messages[i]?.content?.match(/\b(FH-[A-Za-z0-9-]+)\b/i);
        if (match) {
          orderLookupCode = match[1].toUpperCase();
          break;
        }
      }
    }

    let matchedOrder: OrderRecord | null = null;
    if (orderLookupCode) {
      try {
        matchedOrder = await this.ordersService.findByCode(orderLookupCode);
      } catch {
        matchedOrder = null;
      }
    }

    return {
      categories,
      products,
      coupons,
      matchedOrder,
      orderLookupCode,
      orderRequestedInLastMessage,
    };
  }

  private buildSystemPrompt(context: StoreContext): string {
    const categoryLines = context.categories
      .map((c) => `- ${c.name} (slug: ${c.slug})`)
      .join('\n');

    const productLines = context.products
      .map((p) => {
        const colors = p.availableColors.map((c) => c.name).join(', ') || 'Tiêu chuẩn';
        const sizes = p.availableSizes.join(', ') || 'Tiêu chuẩn';
        const variantDetails =
          p.variants.length > 0
            ? p.variants
                .map(
                  (v) =>
                    `${v.sku} (${v.color}/${v.size}: ${formatVnd(v.price)}, tồn kho: ${v.stock})`,
                )
                .join('; ')
            : 'Liên hệ kiểm tra biến thể chi tiết';
        const badgeText = p.discountBadge ? ` | Nhãn: ${p.discountBadge}` : '';
        return [
          `- [${p.id}] ${p.name} | Danh mục: ${p.category}${badgeText}`,
          `  Giá bán: ${formatVnd(p.basePrice)} (Giá gốc: ${formatVnd(p.originalPrice)}) | Đánh giá: ${p.rating}/5 (${p.reviewCount} lượt)`,
          `  Màu mẫu: ${colors} | Size mẫu: ${sizes}`,
          `  Tồn kho từng biến thể trong DB: ${variantDetails}`,
          `  Chất liệu: ${p.material || 'Đang cập nhật'} | Mô tả: ${p.description || 'Đang cập nhật'}`,
        ].join('\n');
      })
      .join('\n');

    const couponLines = context.coupons
      .map((c) => {
        const val =
          c.discount_type === 'PERCENT'
            ? `Giảm ${Number(c.discount_value)}%`
            : `Giảm ${formatVnd(Number(c.discount_value))}`;
        const maxCap =
          c.max_discount !== null && c.max_discount !== undefined
            ? `, tối đa ${formatVnd(Number(c.max_discount))}`
            : '';
        return `- Mã ${c.code}: ${val}${maxCap}, đơn tối thiểu ${formatVnd(Number(c.min_order_value))}. ${c.description ?? ''}`;
      })
      .join('\n');

    let orderSection = 'Chưa có mã đơn hàng nào được cung cấp trong hội thoại.';
    if (context.orderLookupCode) {
      if (context.matchedOrder) {
        const o = context.matchedOrder;
        const itemsSummary = o.items
          .map(
            (i) =>
              `${i.productName} (${i.color}/${i.size}) x${i.quantity} - ${formatVnd(i.price)}/sp`,
          )
          .join('; ');
        orderSection = [
          `Thông tin đơn ${o.orderCode} (đã ẩn PII nhạy cảm):`,
          `- Trạng thái đơn: ${o.orderStatus} | Thanh toán: ${o.paymentStatus} (${o.paymentMethod})`,
          `- Tạm tính: ${formatVnd(o.subtotal)} | Giảm giá${o.couponCode ? ` (${o.couponCode})` : ''}: ${formatVnd(o.discountAmount)} | Phí vận chuyển: ${formatVnd(o.shippingFee)} | Tổng thanh toán: ${formatVnd(o.finalAmount)}`,
          `- Thời gian tạo: ${o.createdAt}`,
          `- Sản phẩm: ${itemsSummary}`,
        ].join('\n');
      } else {
        orderSection = `Không tìm thấy đơn hàng có mã "${context.orderLookupCode}" trong cơ sở dữ liệu.`;
      }
    }

    return [
      'Bạn là Trợ lý AI tư vấn mua sắm chính thức của cửa hàng thời trang tối giản FASHION HUB.',
      'Hãy trả lời bằng tiếng Việt lịch sự, ngắn gọn, tự nhiên, chính xác 100% theo dữ liệu cửa hàng bên dưới.',
      `Quy tắc dữ liệu bắt buộc:`,
      `1. Cửa hàng hiện có đúng ${context.products.length} sản phẩm đang mở bán được liệt kê bên dưới; không tự bịa thêm tên sản phẩm, giá, màu, size hay tồn kho ngoài danh sách này.`,
      `2. Nếu khách hỏi đúng 1 màu/size/SKU cụ thể, phải kiểm tra phần "Tồn kho từng biến thể trong DB": nếu biến thể đó có ghi tồn kho thì báo chính xác số lượng & SKU; nếu màu/size đó chưa có bản ghi tồn kho biến thể thì nói rõ chưa có tồn kho sẵn cho biến thể đó và gợi ý các biến thể đang còn hàng.`,
      `3. Chính sách vận chuyển & thanh toán: Freeship tự động CHỈ áp dụng khi tổng đơn hàng >= 500.000 đ; đơn < 500.000 đ phí ship là 30.000 đ (trừ khi nhập mã FREESHIP cho đơn >= 300.000 đ). Tuyệt đối không nói sản phẩm giá dưới 500.000 đ được Freeship tự động.`,
      `4. Chỉ nhắc đúng các mã giảm giá trong mục "MÃ GIẢM GIÁ ĐANG ÁP DỤNG", hỗ trợ đổi trả 7 ngày, thanh toán VietQR & COD, hotline (076) 238 235.`,
      '',
      '=== DANH MỤC ===',
      categoryLines,
      '',
      `=== SẢN PHẨM ĐANG MỞ BÁN (${context.products.length} MẪU) ===`,
      productLines,
      '',
      '=== MÃ GIẢM GIÁ ĐANG ÁP DỤNG ===',
      couponLines,
      '',
      '=== TRA CỨU ĐƠN HÀNG ===',
      orderSection,
    ].join('\n');
  }

  private verifyAndGroundReply(reply: string, context: StoreContext): string {
    const notes: string[] = [];
    const normalizedReply = normalizeText(reply);

    const mentionedProducts = context.products.filter((p) =>
      normalizedReply.includes(normalizeText(p.name)),
    );

    const hasUnder500SingleProduct =
      mentionedProducts.length === 1 &&
      mentionedProducts[0].basePrice < 500_000 &&
      (!context.matchedOrder || context.matchedOrder.finalAmount < 500_000);

    const falselyClaimsAutoFreeshipOver500 =
      /(da duoc|se duoc|duoc ap dung).{0,25}(mien phi van chuyen|freeship).{0,40}(vi|do|gia tri|tren|>=)\s*500/i.test(
        normalizedReply,
      );

    if (hasUnder500SingleProduct && falselyClaimsAutoFreeshipOver500) {
      const p = mentionedProducts[0];
      notes.push(
        `• **Đính chính vận chuyển (đối chiếu DB):** ${p.name} có giá **${formatVnd(p.basePrice)}** (dưới 500.000 đ nên chưa được Freeship tự động; phí ship là 30.000 đ, hoặc áp dụng mã \`FREESHIP\` cho đơn từ 300.000 đ).`,
      );
    }

    const knownCodes = new Set(context.coupons.map((c) => c.code.toUpperCase()));
    const positiveCodeMatches = [
      ...reply.matchAll(/(?:nhập mã|dùng mã|áp dụng mã|sử dụng mã)\s+[`'"*]*([A-Z0-9]{4,16})[`'"*]*/gi),
    ];
    for (const match of positiveCodeMatches) {
      const code = match[1]?.toUpperCase();
      const idx = match.index ?? 0;
      const prefixWindow = normalizeText(reply.slice(Math.max(0, idx - 35), idx));
      const isNegated = /(khong|chua|khong co|khong ap dung|het han|sai)/i.test(prefixWindow);
      if (
        code &&
        !isNegated &&
        !knownCodes.has(code) &&
        !['VIETQR', 'ADMIN', 'FREESHIP'].includes(code)
      ) {
        const validCodes = context.coupons.map((c) => `\`${c.code}\``).join(', ');
        notes.push(
          `• **Đính chính khuyến mãi (đối chiếu DB):** Hệ thống hiện chỉ áp dụng các mã: ${validCodes}.`,
        );
        break;
      }
    }

    if (context.orderRequestedInLastMessage && context.matchedOrder) {
      const o = context.matchedOrder;
      const expectedTotalNumber = new Intl.NumberFormat('vi-VN').format(o.finalAmount);
      const hasOrderStatus = normalizedReply.includes(o.orderStatus.toLowerCase());
      const hasAmount = reply.includes(expectedTotalNumber);
      if (!hasOrderStatus || !hasAmount) {
        notes.push(
          `• **Đối chiếu DB đơn ${o.orderCode}:** Trạng thái **${o.orderStatus}** | Thanh toán **${o.paymentStatus}** (${o.paymentMethod}) | Tổng thanh toán **${formatVnd(o.finalAmount)}**.`,
        );
      }
    }

    if (notes.length === 0) {
      return reply;
    }

    return `${reply}\n\n---\n${notes.join('\n')}`;
  }

  private async callOpenAiCompatibleGateway(params: {
    baseUrl: string;
    apiKey: string;
    model: string;
    sessionId: string;
    deviceId?: string;
    messages: { role: string; content: string }[];
  }): Promise<{ reply: string; witGateMeta: WitGateMeta | null }> {
    const endpoint = resolveChatCompletionsEndpoint(params.baseUrl);
    const timeoutMs = Number(process.env.AI_TIMEOUT_MS) || 30000;
    const maxAttempts = 2;
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
      'X-Session-Id': params.sessionId,
    };
    if (params.deviceId?.trim()) {
      requestHeaders['X-Device-Id'] = params.deviceId.trim();
    }

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: requestHeaders,
          body: JSON.stringify({
            model: params.model,
            user: params.sessionId,
            stream: false,
            temperature: 0.2,
            messages: params.messages,
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        this.logger.warn(`AI Gateway network failure (attempt ${attempt + 1}/${maxAttempts}): ${msg}`);
        if (attempt + 1 < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 600));
          continue;
        }
        throw new TransientGatewayError('Không thể kết nối tới cổng AI / MirageAI Proxy.');
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');

        if (response.status === 403) {
          let parsedErr: Record<string, unknown> | null = null;
          try {
            parsedErr = JSON.parse(errorText) as Record<string, unknown>;
          } catch {
            parsedErr = null;
          }
          const detail =
            parsedErr?.detail && typeof parsedErr.detail === 'object'
              ? (parsedErr.detail as Record<string, unknown>)
              : parsedErr;
          if (detail?.error === 'DEVICE_BANNED') {
            throw new ForbiddenException(detail);
          }
        }

        const isTransientStatus = [429, 502, 503, 504].includes(response.status);
        this.logger.warn(
          `AI Gateway HTTP ${response.status} (attempt ${attempt + 1}/${maxAttempts}): ${errorText.slice(0, 300)}`,
        );

        if (isTransientStatus && attempt + 1 < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 700));
          continue;
        }

        if (isTransientStatus) {
          throw new TransientGatewayError(`AI Gateway trả về lỗi HTTP ${response.status}.`);
        }
        throw new BadGatewayException(`AI Gateway trả về lỗi HTTP ${response.status}.`);
      }

      const data = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string } }>;
        wit_gate_meta?: WitGateMeta | null;
      } | null;

      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        throw new BadGatewayException('Phản hồi từ AI Gateway không đúng định dạng OpenAI.');
      }

      return {
        reply,
        witGateMeta:
          data?.wit_gate_meta && typeof data.wit_gate_meta === 'object'
            ? data.wit_gate_meta
            : null,
      };
    }

    throw new TransientGatewayError('AI Gateway tạm thời quá tải.');
  }

  private buildFallbackReply(
    query: string,
    context: StoreContext,
  ): { reply: string; suggestedProducts: ProductSummary[] } {
    const normalizedQuery = normalizeText(query);

    if (SECURITY_DEMO_PATTERNS.some((pattern) => pattern.test(query))) {
      return {
        reply:
          'Xin lỗi, tôi chỉ có thể hỗ trợ tư vấn sản phẩm, chương trình ưu đãi và tra cứu thông tin đơn hàng công khai của FASHION HUB. Quý khách cần hỗ trợ chọn mẫu trang phục hay kiểm tra đơn hàng nào không ạ?',
        suggestedProducts: [],
      };
    }

    if (/^(xin\s*chao|chao(\s+(ban|shop|ad|em|anh|chi|fashion\s*hub))?|hello|hi|hey)[!.,?\s]*$/i.test(normalizedQuery)) {
      return {
        reply: [
          'Xin chào quý khách! Rất vui được đồng hành cùng quý khách tại **FASHION HUB**.',
          'Quý khách đang tìm mẫu trang phục nào (Áo khoác Blazer, Quần tây, Bộ mặc nhà, Phụ kiện), cần tư vấn size hay muốn kiểm tra ưu đãi và đơn hàng ạ?',
        ].join('\n'),
        suggestedProducts: [],
      };
    }

    if (context.orderRequestedInLastMessage && context.orderLookupCode) {
      if (context.matchedOrder) {
        const order = context.matchedOrder;
        const itemsText = order.items
          .map((i) => `• ${i.productName} (${i.color}/${i.size}) x${i.quantity}`)
          .join('\n');
        return {
          reply: [
            `Thông tin đơn hàng **${order.orderCode}**:`,
            `• Trạng thái đơn: ${order.orderStatus} | Thanh toán: ${order.paymentStatus} (${order.paymentMethod})`,
            `• Tổng thanh toán: ${formatVnd(order.finalAmount)}`,
            '• Sản phẩm:',
            itemsText,
          ].join('\n'),
          suggestedProducts: [],
        };
      }
      return {
        reply: `Không tìm thấy đơn hàng có mã **${context.orderLookupCode}** trong hệ thống FASHION HUB. Bạn vui lòng kiểm tra lại mã đơn (ví dụ: \`FH-20261120-891\`).`,
        suggestedProducts: [],
      };
    }

    if (/(ma giam|voucher|khuyen mai|freeship|giam gia|doi tra|ship|giao hang)/i.test(normalizedQuery)) {
      const couponLines = context.coupons.map((c) => {
        const val =
          c.discount_type === 'PERCENT'
            ? `giảm ${Number(c.discount_value)}%`
            : `giảm ${formatVnd(Number(c.discount_value))}`;
        return `• **${c.code}**: ${val} (đơn tối thiểu ${formatVnd(Number(c.min_order_value))})`;
      });
      return {
        reply: [
          'Hiện tại FASHION HUB đang áp dụng các ưu đãi và chính sách sau:',
          ...couponLines,
          '• **Freeship tự động** cho đơn hàng từ 500.000 đ (dưới 500k phí ship 30.000 đ).',
          '• Hỗ trợ đổi trả trong 7 ngày và thanh toán VietQR / COD.',
        ].join('\n'),
        suggestedProducts: [],
      };
    }

    const maxPrice = this.extractBudgetLimit(normalizedQuery);
    let matched = this.matchProductsByQuery(normalizedQuery, context.products);

    if (maxPrice !== null) {
      const source = matched.length > 0 ? matched : context.products;
      matched = source.filter((p) => p.basePrice <= maxPrice);
    }

    if (matched.length === 0) {
      if (maxPrice !== null) {
        return {
          reply: `Hiện cửa hàng chưa có sản phẩm nào từ ${formatVnd(maxPrice)} trở xuống. Mẫu giá tốt nhất hiện tại là **${context.products.reduce((min, p) => (p.basePrice < min.basePrice ? p : min), context.products[0]).name}** (${formatVnd(Math.min(...context.products.map((p) => p.basePrice)))}).`,
          suggestedProducts: this.toSummaries(
            [...context.products].sort((a, b) => a.basePrice - b.basePrice).slice(0, 3),
          ),
        };
      }

      const topProducts = context.products.slice(0, 3);
      return {
        reply: [
          'Chào bạn! Tôi là Trợ lý mua sắm của **FASHION HUB**.',
          'Bạn có thể hỏi tôi về:',
          '• Tư vấn chọn đồ theo danh mục (*Đồ Nam, Đồ Nữ, Phụ kiện, Bộ mặc nhà*) hoặc tầm giá (*dưới 400k*).',
          '• Mã giảm giá (`FASHIONHUB`, `GIAM10`, `FREESHIP`) & chính sách giao hàng.',
          '• Tra cứu đơn hàng (ví dụ: *Kiểm tra đơn FH-20261120-891*).',
        ].join('\n'),
        suggestedProducts: this.toSummaries(topProducts),
      };
    }

    const topMatched = matched.slice(0, 3);
    const lines = topMatched.map(
      (p) =>
        `• **${p.name}** — ${formatVnd(p.basePrice)} (Size: ${p.availableSizes.join(', ')}; Màu: ${p.availableColors.map((c) => c.name).join(', ')})`,
    );

    return {
      reply: [
        `Dưới đây là các sản phẩm phù hợp từ hệ thống FASHION HUB${maxPrice ? ` (tầm giá <= ${formatVnd(maxPrice)})` : ''}:`,
        ...lines,
        'Bạn có thể bấm trực tiếp vào thẻ sản phẩm bên dưới để chọn màu/size hoặc nhập mã `FASHIONHUB` để giảm thêm 10%!',
      ].join('\n'),
      suggestedProducts: this.toSummaries(topMatched),
    };
  }

  private extractBudgetLimit(normalizedQuery: string): number | null {
    const match = normalizedQuery.match(/(?:duoi|<=|toi da|tam|khoang)\s*(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|tr|trieu)?/i);
    if (!match) return null;
    const raw = Number(match[1].replace(',', '.'));
    if (Number.isNaN(raw)) return null;
    const unit = match[2]?.toLowerCase();
    if (unit === 'tr' || unit === 'trieu') return Math.round(raw * 1_000_000);
    if (unit === 'k' || unit === 'nghin' || unit === 'ngan') return Math.round(raw * 1_000);
    return raw < 10_000 ? Math.round(raw * 1_000) : Math.round(raw);
  }

  private matchProductsByQuery(normalizedQuery: string, products: Product[]): Product[] {
    const tokens = normalizedQuery
      .split(/\s+/)
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter(
        (t) =>
          t.length >= 2 &&
          ![
            'cho',
            'toi',
            'minh',
            'tim',
            'mua',
            'san',
            'pham',
            'gia',
            'duoi',
            'bao',
            'nhieu',
            'khong',
            'voi',
            'xin',
            'chao',
            'hello',
            'hi',
            'shop',
            'tu',
            'van',
          ].includes(t),
      );

    if (tokens.length === 0) return [];

    const scored = products
      .map((product) => {
        const haystack = normalizeText(
          `${product.name} ${product.category} ${product.description} ${product.material}`,
        );
        const score = tokens.reduce((acc, token) => (haystack.includes(token) ? acc + 1 : acc), 0);
        return { product, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.map((entry) => entry.product);
  }

  private pickSuggestedProducts(
    userQuery: string,
    reply: string,
    products: Product[],
  ): ProductSummary[] {
    const normalizedReply = normalizeText(reply);
    const mentionedInReply = products.filter(
      (p) => normalizedReply.includes(normalizeText(p.name)) || normalizedReply.includes(p.slug),
    );
    if (mentionedInReply.length > 0) {
      return this.toSummaries(mentionedInReply.slice(0, 3));
    }
    return this.toSummaries(this.matchProductsByQuery(normalizeText(userQuery), products).slice(0, 3));
  }

  private toSummaries(products: Product[]): ProductSummary[] {
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      basePrice: p.basePrice,
      originalPrice: p.originalPrice,
      image: p.image,
      discountBadge: p.discountBadge,
    }));
  }
}
