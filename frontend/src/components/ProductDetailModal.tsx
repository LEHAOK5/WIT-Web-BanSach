'use client';

import React, { useState } from 'react';
import { X, Star, ShieldCheck, Truck, RotateCcw, Check } from 'lucide-react';
import { Product } from '@/types';
import { useCartStore } from '@/store/useCartStore';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export default function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  if (!product) return null;

  const { addItem, openCart } = useCartStore();
  const [selectedColor, setSelectedColor] = useState(product.availableColors[0]?.name || 'Be');
  const [selectedSize, setSelectedSize] = useState(product.availableSizes[0] || 'L');
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const images = product.images && product.images.length > 0 ? product.images : [product.image];

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
  };

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: images[activeImageIndex] || product.image,
      color: selectedColor,
      size: selectedSize,
      price: product.basePrice,
      originalPrice: product.originalPrice,
      quantity,
      stock: 50,
    });
  };

  const handleBuyNow = () => {
    handleAddToCart();
    onClose();
    openCart();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div
        className="relative bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-stone-200 animate-scaleUp max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 bg-stone-100 hover:bg-stone-200 text-stone-700 p-2 rounded-full transition"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-8">
          {/* Breadcrumbs */}
          <nav className="text-xs text-stone-500 mb-6 flex items-center gap-1.5 flex-wrap">
            <span>Trang chủ</span>
            <span>&gt;</span>
            <span>Thời trang {product.category}</span>
            <span>&gt;</span>
            <span className="text-stone-900 font-semibold">{product.name}</span>
          </nav>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Left Media Gallery (Thumbnails + Main Image) */}
            <div className="md:col-span-6 flex flex-col-reverse sm:flex-row gap-3">
              {/* Thumbnails vertical stack */}
              <div className="flex sm:flex-col gap-2 overflow-x-auto sm:overflow-visible">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-20 rounded-lg overflow-hidden border-2 transition flex-shrink-0 ${
                      activeImageIndex === idx
                        ? 'border-stone-950 ring-1 ring-stone-950'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>

              {/* Main Image */}
              <div className="relative flex-1 aspect-[3/4] bg-stone-100 rounded-xl overflow-hidden">
                <img
                  src={images[activeImageIndex] || product.image}
                  alt={product.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            {/* Right Product Details & Actions */}
            <div className="md:col-span-6 space-y-5">
              {/* Title & Reviews */}
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-stone-900 font-serif leading-snug">
                  {product.name}
                </h1>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-stone-500 font-medium">
                    ({product.reviewCount} đánh giá từ khách hàng)
                  </span>
                </div>
              </div>

              {/* Pricing */}
              <div className="flex items-baseline gap-3 p-3 bg-stone-50 rounded-xl">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#C2410C]">
                  {formatPrice(product.basePrice)}
                </span>
                {product.originalPrice > product.basePrice && (
                  <>
                    <span className="text-sm text-stone-400 line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                    <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded">
                      -
                      {Math.round(
                        ((product.originalPrice - product.basePrice) / product.originalPrice) * 100
                      )}
                      %
                    </span>
                  </>
                )}
              </div>

              {/* Color Selection */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-stone-900">
                  <span>Chọn màu:</span>
                  <span className="text-stone-600 font-normal">{selectedColor}</span>
                </div>
                <div className="flex gap-2.5">
                  {product.availableColors.map((color) => {
                    const isSelected = selectedColor === color.name;
                    return (
                      <button
                        key={color.name}
                        onClick={() => setSelectedColor(color.name)}
                        className={`relative w-8 h-8 rounded-full border-2 transition flex items-center justify-center ${
                          isSelected ? 'border-stone-900 scale-110 shadow-sm' : 'border-stone-300'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                      >
                        {isSelected && (
                          <Check
                            className={`w-4 h-4 ${
                              color.hex === '#FFFFFF' || color.hex.toLowerCase() === '#fdfbf7'
                                ? 'text-black'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size Selection */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-stone-900">
                  <span>Chọn kích thước:</span>
                  <button className="text-xs text-amber-800 underline hover:text-amber-900">
                    Bảng quy đổi kích thước (Size Chart)
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.availableSizes.map((size) => {
                    const isSelected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        className={`min-w-11 h-10 px-3 rounded-lg text-xs font-bold border transition ${
                          isSelected
                            ? 'bg-stone-950 text-white border-stone-950 shadow-sm'
                            : 'bg-white text-stone-800 border-stone-300 hover:border-stone-950'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Counter */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-stone-900">Số lượng:</span>
                <div className="flex items-center w-32 border border-stone-300 rounded-lg overflow-hidden bg-white">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-9 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold"
                  >
                    -
                  </button>
                  <span className="flex-1 text-center font-semibold text-sm text-stone-900">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-9 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Action CTA Buttons (Exactly like Mockup) */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={handleAddToCart}
                  className="w-full bg-white border-2 border-stone-950 text-stone-950 font-bold text-xs sm:text-sm py-3 rounded-xl hover:bg-stone-100 transition shadow-sm"
                >
                  THÊM VÀO GIỎ HÀNG
                </button>
                <button
                  onClick={handleBuyNow}
                  className="w-full bg-stone-950 text-white font-bold text-xs sm:text-sm py-3 rounded-xl hover:bg-stone-800 transition shadow-md"
                >
                  MUA NGAY
                </button>
              </div>

              {/* Description & Policies */}
              <div className="border-t border-stone-200 pt-4 space-y-3 text-xs text-stone-600 leading-relaxed">
                <div>
                  <strong className="text-stone-900 block mb-1">Mô tả sản phẩm:</strong>
                  <p>{product.description}</p>
                </div>
                <div>
                  <strong className="text-stone-900 block mb-1">Chất liệu:</strong>
                  <p>{product.material}</p>
                </div>
                <div className="bg-stone-50 p-3 rounded-lg space-y-1.5 text-stone-700">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Bảo hành chính hãng, đổi trả miễn phí trong 7 ngày</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>Ship COD toàn quốc, kiểm tra hàng trước khi thanh toán</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
