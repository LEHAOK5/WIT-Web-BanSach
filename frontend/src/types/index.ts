export interface ProductVariant {
  id: string;
  sku: string;
  color: string;
  colorHex: string;
  size: string;
  price: number;
  originalPrice: number;
  stock: number;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  categorySlug: string;
  basePrice: number;
  originalPrice: number;
  discountBadge?: string;
  rating: number;
  reviewCount: number;
  image: string;
  images: string[];
  description: string;
  material: string;
  variants: ProductVariant[];
  availableColors: { name: string; hex: string }[];
  availableSizes: string[];
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  color: string;
  size: string;
  price: number;
  originalPrice: number;
  quantity: number;
  stock: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  itemCount: number;
}

export interface OrderItemPayload {
  productId: string;
  productName: string;
  color: string;
  size: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface CreateOrderPayload {
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  paymentMethod: 'VIETQR' | 'COD';
  couponCode?: string;
  items: OrderItemPayload[];
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: 'UNPAID' | 'PAID' | 'REFUNDED';
  orderStatus: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  couponCode?: string;
  items: OrderItemPayload[];
  qrCodeUrl?: string;
  createdAt: string;
  updatedAt: string;
}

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

export interface ChatProductSuggestion {
  id: string;
  name: string;
  slug: string;
  category: string;
  basePrice: number;
  originalPrice: number;
  image: string;
  discountBadge?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedProducts?: ChatProductSuggestion[];
  mode?: ChatProviderMode;
  protectionEnabled?: boolean;
  witGateMeta?: WitGateMeta | null;
  actionDecision?: 'APPROVED' | 'REJECTED';
}

export interface ChatResponse {
  reply: string;
  sessionId: string;
  mode: ChatProviderMode;
  model: string;
  protectionEnabled: boolean;
  witGateMeta: WitGateMeta | null;
  suggestedProducts: ChatProductSuggestion[];
}

export interface WitGateBanInfo {
  error?: string;
  message?: string;
  reason?: string;
  device_id?: string;
  deviceId?: string;
  ip?: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    WIT_GATE_DEVICE_ID?: string;
    WITGateLockout?: (info?: WitGateBanInfo) => void;
  }
}
