'use client';

import React from 'react';
import { Star, ShoppingBag, Eye } from 'lucide-react';
import { Product } from '@/types';
import { useCartStore } from '@/store/useCartStore';

interface ProductCardProps {
  product: Product;
  onOpenDetail: (product: Product) => void;
}

export default function ProductCard({ product, onOpenDetail }: ProductCardProps) {
  const { addItem } = useCartStore();

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: product.image,
      color: product.availableColors[0]?.name || 'Tiêu chuẩn',
      size: product.availableSizes[0] || 'L',
      price: product.basePrice,
      originalPrice: product.originalPrice,
      quantity: 1,
      stock: 50,
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
  };

  return (
    <div
      onClick={() => onOpenDetail(product)}
      className="group relative bg-white rounded-2xl border border-stone-200/80 overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer"
    >
      {/* Product Image & Badges */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
        />

        {/* Discount / Status Badge */}
        {product.discountBadge && (
          <span className="absolute top-3 left-3 bg-[#E28A55] text-white text-[11px] font-bold px-2.5 py-1 rounded-md shadow-sm">
            {product.discountBadge}
          </span>
        )}

        {/* Quick View Floating Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail(product);
          }}
          className="absolute top-3 right-3 bg-white/90 hover:bg-white text-stone-800 p-2 rounded-full shadow opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          title="Xem chi tiết"
          aria-label="Xem chi tiết"
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Round Quick Add Button (Bottom Right of Image, exactly like Mockup) */}
        <button
          onClick={handleQuickAdd}
          className="absolute bottom-3 right-3 bg-stone-900 text-white p-2.5 rounded-full hover:bg-stone-800 shadow-md transition transform active:scale-90"
          title="Thêm nhanh vào giỏ"
          aria-label="Thêm nhanh vào giỏ"
        >
          <ShoppingBag className="w-4 h-4" />
        </button>
      </div>

      {/* Product Info */}
      <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
        <div className="space-y-1.5">
          <h3 className="font-semibold text-stone-900 text-sm sm:text-base line-clamp-1 group-hover:text-amber-800 transition">
            {product.name}
          </h3>

          {/* Pricing */}
          <div className="flex items-baseline gap-2">
            <span className="text-stone-950 font-bold text-sm sm:text-base">
              {formatPrice(product.basePrice)}
            </span>
            {product.originalPrice > product.basePrice && (
              <span className="text-stone-400 text-xs line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Rating Stars */}
          <div className="flex items-center gap-1 pt-0.5">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < product.rating
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-stone-300'
                }`}
              />
            ))}
            <span className="text-[11px] text-stone-500 ml-1">
              ({product.reviewCount})
            </span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={handleQuickAdd}
          className="w-full bg-white border border-stone-800 text-stone-900 font-semibold text-xs sm:text-sm py-2.5 rounded-lg hover:bg-stone-900 hover:text-white transition duration-200 flex items-center justify-center gap-1.5"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Thêm vào giỏ</span>
        </button>
      </div>
    </div>
  );
}
