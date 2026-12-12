'use client';

import React from 'react';
import { Category } from '@/types';

interface CategoriesProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (slug: string | null) => void;
}

export default function Categories({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategoriesProps) {
  return (
    <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Title */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight font-serif">
            Danh mục nổi bật
          </h2>
          <p className="text-stone-500 text-sm mt-1">
            Khám phá các bộ sưu tập thời trang theo phong cách riêng của bạn
          </p>
        </div>
        {selectedCategory && (
          <button
            onClick={() => onSelectCategory(null)}
            className="text-xs sm:text-sm font-semibold text-stone-700 hover:text-black underline"
          >
            Xem tất cả
          </button>
        )}
      </div>

      {/* Grid of 4 Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.slug;
          return (
            <div
              key={cat.id}
              onClick={() => onSelectCategory(isSelected ? null : cat.slug)}
              className={`group cursor-pointer rounded-2xl p-3 sm:p-4 text-center transition-all duration-300 transform hover:-translate-y-1.5 ${
                isSelected
                  ? 'bg-amber-100/80 ring-2 ring-stone-900 shadow-md'
                  : 'bg-[#F4EDE4] hover:bg-[#EFE6DC] hover:shadow-lg'
              }`}
            >
              {/* Image Container with rounded top and subtle padding */}
              <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-3 bg-stone-200">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              {/* Category Name */}
              <h3 className="font-bold text-stone-900 text-sm sm:text-base tracking-wide">
                {cat.name}
              </h3>
              <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                {cat.itemCount} sản phẩm
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
