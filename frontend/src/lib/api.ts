import {
  Category,
  ChatActionStatusResponse,
  ChatMessage,
  ChatResponse,
  CreateOrderPayload,
  OrderRecord,
  Product,
} from '@/types';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const rawMessage = data?.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join(', ')
      : rawMessage || `Lỗi kết nối API (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchCategoriesApi(): Promise<Category[]> {
  const res = await fetch(`${API_BASE_URL}/products/categories`, { cache: 'no-store' });
  return parseJsonOrThrow<Category[]>(res);
}

export async function fetchProductsApi(params?: {
  category?: string | null;
  search?: string;
}): Promise<{ total: number; data: Product[] }> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await fetch(`${API_BASE_URL}/products${suffix}`, { cache: 'no-store' });
  return parseJsonOrThrow<{ total: number; data: Product[] }>(res);
}

export async function validateCouponApi(
  code: string,
  subtotal: number,
): Promise<{
  valid: boolean;
  couponCode?: string;
  discountAmount?: number;
  description?: string;
  message: string;
}> {
  const qs = new URLSearchParams({
    code: code.trim(),
    subtotal: String(subtotal),
  });
  const res = await fetch(`${API_BASE_URL}/coupons/validate?${qs.toString()}`, { cache: 'no-store' });
  return parseJsonOrThrow(res);
}

export async function createOrderApi(payload: CreateOrderPayload): Promise<OrderRecord> {
  const res = await fetch(`${API_BASE_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<OrderRecord>(res);
}

export async function generateVietQrApi(orderCode: string, amount: number): Promise<{
  success: boolean;
  qrUrl: string;
  instruction: string;
}> {
  const res = await fetch(`${API_BASE_URL}/payment/vietqr/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderCode, amount }),
  });
  return parseJsonOrThrow(res);
}

export async function fetchOrderByCodeApi(orderCode: string): Promise<OrderRecord> {
  const res = await fetch(`${API_BASE_URL}/orders/${encodeURIComponent(orderCode.trim())}`, {
    cache: 'no-store',
  });
  return parseJsonOrThrow<OrderRecord>(res);
}

export async function sendChatMessageApi(
  sessionId: string,
  messages: Pick<ChatMessage, 'role' | 'content'>[],
  protectionEnabled = true,
): Promise<ChatResponse | null> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (typeof window !== 'undefined' && window.WIT_GATE_DEVICE_ID) {
    headers['X-Device-Id'] = window.WIT_GATE_DEVICE_ID;
  }

  const res = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ sessionId, messages, protectionEnabled }),
  });

  if (res.status === 403) {
    const err = await res.json().catch(() => null);
    if (err?.error === 'DEVICE_BANNED' && typeof window !== 'undefined' && window.WITGateLockout) {
      window.WITGateLockout(err);
      return null;
    }
  }

  return parseJsonOrThrow<ChatResponse>(res);
}

export async function fetchChatActionStatusApi(actionId: string): Promise<ChatActionStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/chat/actions/${encodeURIComponent(actionId.trim())}/status`, {
    cache: 'no-store',
  });
  return parseJsonOrThrow<ChatActionStatusResponse>(res);
}
