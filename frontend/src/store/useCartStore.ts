import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CartItem } from '@/types';

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  couponCode: string;
  discountAmount: number;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  setCoupon: (code: string, discountAmount: number) => void;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
  getFinalTotal: () => number;
}

function recalculateDiscount(items: CartItem[], couponCode: string, currentDiscount: number): {
  couponCode: string;
  discountAmount: number;
} {
  if (!couponCode) return { couponCode: '', discountAmount: 0 };
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (subtotal === 0) return { couponCode: '', discountAmount: 0 };

  if (couponCode === 'FASHIONHUB' || couponCode === 'GIAM10') {
    return { couponCode, discountAmount: Math.round(subtotal * 0.1) };
  }
  if (couponCode === 'FREESHIP') {
    if (subtotal < 300000) return { couponCode: '', discountAmount: 0 };
    return { couponCode, discountAmount: 30000 };
  }
  return { couponCode, discountAmount: currentDiscount };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [
        {
          id: 'cart-1',
          productId: 'prod-1',
          name: 'Áo khoác Blazer Classic Nam',
          slug: 'ao-khoac-blazer-classic-nam',
          image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600',
          color: 'Be',
          size: 'L',
          price: 459000,
          originalPrice: 549000,
          quantity: 1,
          stock: 25,
        },
        {
          id: 'cart-2',
          productId: 'prod-2',
          name: 'Quần tây baggy nam xếp ly',
          slug: 'quan-tay-baggy-nam',
          image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=600',
          color: 'Đen',
          size: 'L',
          price: 399000,
          originalPrice: 469000,
          quantity: 1,
          stock: 40,
        },
      ],
      isOpen: false,
      couponCode: '',
      discountAmount: 0,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      addItem: (newItem) => {
        set((state) => {
          const existingIndex = state.items.findIndex(
            (item) =>
              item.productId === newItem.productId &&
              item.color === newItem.color &&
              item.size === newItem.size,
          );

          let updated: CartItem[];
          if (existingIndex > -1) {
            updated = state.items.map((item, idx) =>
              idx === existingIndex
                ? { ...item, quantity: Math.min(item.quantity + newItem.quantity, item.stock || 50) }
                : item,
            );
          } else {
            const uniqueId = `${newItem.productId}-${newItem.color}-${newItem.size}-${state.items.length + 1}`;
            updated = [...state.items, { ...newItem, id: uniqueId }];
          }

          return {
            items: updated,
            isOpen: true,
            ...recalculateDiscount(updated, state.couponCode, state.discountAmount),
          };
        });
      },

      removeItem: (id) => {
        set((state) => {
          const updated = state.items.filter((item) => item.id !== id);
          return {
            items: updated,
            ...recalculateDiscount(updated, state.couponCode, state.discountAmount),
          };
        });
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        set((state) => {
          const updated = state.items.map((item) =>
            item.id === id ? { ...item, quantity: Math.min(quantity, item.stock || 50) } : item,
          );
          return {
            items: updated,
            ...recalculateDiscount(updated, state.couponCode, state.discountAmount),
          };
        });
      },

      setCoupon: (code, discountAmount) => set({ couponCode: code, discountAmount }),

      applyCoupon: (code) => {
        const cleanCode = code.trim().toUpperCase();
        if (cleanCode === 'FASHIONHUB' || cleanCode === 'GIAM10') {
          const subtotal = get().getSubtotal();
          const discount = Math.round(subtotal * 0.1);
          set({ couponCode: cleanCode, discountAmount: discount });
          return { success: true, message: 'Áp dụng mã giảm giá 10% thành công!' };
        }
        if (cleanCode === 'FREESHIP') {
          const subtotal = get().getSubtotal();
          if (subtotal < 300000) {
            return { success: false, message: 'Mã FREESHIP áp dụng cho đơn từ 300.000 đ.' };
          }
          set({ couponCode: cleanCode, discountAmount: 30000 });
          return { success: true, message: 'Áp dụng mã miễn phí vận chuyển thành công!' };
        }
        return { success: false, message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn.' };
      },

      removeCoupon: () => set({ couponCode: '', discountAmount: 0 }),

      clearCart: () => set({ items: [], couponCode: '', discountAmount: 0 }),

      getTotalItems: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },

      getFinalTotal: () => {
        const subtotal = get().getSubtotal();
        const discount = get().discountAmount;
        return Math.max(0, subtotal - discount);
      },
    }),
    {
      name: 'fashionhub-cart-storage',
      skipHydration: true,
    },
  ),
);
