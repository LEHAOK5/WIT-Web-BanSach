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
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
  getFinalTotal: () => number;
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
          name: 'Quần tây baggy nam',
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
              item.size === newItem.size
          );

          if (existingIndex > -1) {
            const updated = [...state.items];
            updated[existingIndex].quantity += newItem.quantity;
            return { items: updated, isOpen: true };
          }

          const uniqueId = `${newItem.productId}-${newItem.color}-${newItem.size}-${Date.now()}`;
          return {
            items: [...state.items, { ...newItem, id: uniqueId }],
            isOpen: true,
          };
        });
      },

      removeItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }));
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity: Math.min(quantity, item.stock) } : item
          ),
        }));
      },

      applyCoupon: (code) => {
        const cleanCode = code.trim().toUpperCase();
        if (cleanCode === 'FASHIONHUB' || cleanCode === 'GIAM10') {
          const subtotal = get().getSubtotal();
          const discount = Math.round(subtotal * 0.1);
          set({ couponCode: cleanCode, discountAmount: discount });
          return { success: true, message: 'Áp dụng mã giảm giá 10% thành công!' };
        }
        if (cleanCode === 'FREESHIP') {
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
    }
  )
);
