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
}

export interface ChatResponse {
  reply: string;
  sessionId: string;
  mode: ChatProviderMode;
  model: string;
  suggestedProducts: ChatProductSuggestion[];
}
