'use client';

import React, { useState, useMemo, useRef } from 'react';
import Header from '@/components/Header';
import HeroBanner from '@/components/HeroBanner';
import Categories from '@/components/Categories';
import ProductCard from '@/components/ProductCard';
import ProductDetailModal from '@/components/ProductDetailModal';
import CartDrawer from '@/components/CartDrawer';
import Footer from '@/components/Footer';
import { mockCategories, mockProducts } from '@/data/mockProducts';
import { Product } from '@/types';
import { Sparkles, TrendingUp, ShieldCheck, Truck, RefreshCw, Headphones } from 'lucide-react';

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeProductModal, setActiveProductModal] = useState<Product | null>(null);
  const productsRef = useRef<HTMLDivElement>(null);

  // Filter products by selected category
  const filteredProducts = useMemo(() => {
    if (!selectedCategory) return mockProducts;
    return mockProducts.filter((p) => p.categorySlug === selectedCategory);
  }, [selectedCategory]);

  const scrollToProducts = () => {
    productsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-stone-50/50 flex flex-col font-sans">
      {/* 1. Sticky Navigation Header */}
      <Header />

      {/* 2. Hero Banner (BST Thu Đông 2026 - Giảm đến 30%) */}
      <HeroBanner onExploreClick={scrollToProducts} />

      {/* 3. Featured Categories (Đồ Nam, Đồ Nữ, Phụ kiện, Bộ mặc nhà) */}
      <Categories
        categories={mockCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Value Proposition Highlights */}
      <section className="bg-white py-6 border-y border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-700 flex-shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-stone-900">Giao hàng toàn quốc</h4>
                <p className="text-[11px] text-stone-500">Miễn phí đơn từ 500k</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-stone-900">Chất lượng cao cấp</h4>
                <p className="text-[11px] text-stone-500">Vải tuyển chọn tỉ mỉ</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 flex-shrink-0">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-stone-900">Đổi trả trong 7 ngày</h4>
                <p className="text-[11px] text-stone-500">Thủ tục nhanh chóng</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-700 flex-shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-stone-900">Hỗ trợ tận tình</h4>
                <p className="text-[11px] text-stone-500">Hotline: (076) 238 235</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Best Sellers Section (Sản phẩm bán chạy) */}
      <section ref={productsRef} className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 uppercase tracking-widest mb-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Trending Now</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight font-serif">
              {selectedCategory
                ? `Danh mục: ${mockCategories.find((c) => c.slug === selectedCategory)?.name}`
                : 'Sản phẩm bán chạy'}
            </h2>
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`text-xs px-4 py-2 rounded-full font-semibold transition ${
                selectedCategory === null
                  ? 'bg-stone-950 text-white shadow-sm'
                  : 'bg-white border border-stone-300 text-stone-700 hover:border-stone-900'
              }`}
            >
              Tất cả
            </button>
            {mockCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`text-xs px-4 py-2 rounded-full font-semibold transition whitespace-nowrap ${
                  selectedCategory === cat.slug
                    ? 'bg-stone-950 text-white shadow-sm'
                    : 'bg-white border border-stone-300 text-stone-700 hover:border-stone-900'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenDetail={(p) => setActiveProductModal(p)}
            />
          ))}
        </div>
      </section>

      {/* Secondary Promo Banner */}
      <section className="bg-stone-900 text-white py-12 px-4 sm:px-6 lg:px-8 mb-12 max-w-7xl mx-auto rounded-3xl overflow-hidden relative shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="bg-[#E28A55] text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            ƯU ĐÃI ĐỘC QUYỀN ONLINE
          </span>
          <h3 className="text-2xl sm:text-4xl font-extrabold font-serif">
            Giảm thêm 10% cho đơn hàng đầu tiên
          </h3>
          <p className="text-stone-300 text-sm leading-relaxed">
            Áp dụng mã <strong className="text-white underline">FASHIONHUB</strong> tại trang thanh toán. Hỗ trợ quét mã VietQR tự động khớp đơn trong 3 giây.
          </p>
          <div className="pt-2">
            <button
              onClick={scrollToProducts}
              className="bg-white text-stone-950 hover:bg-stone-200 font-bold text-xs sm:text-sm px-6 py-3 rounded-full transition shadow-md"
            >
              Khám phá ngay
            </button>
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-96 h-96 bg-stone-800/50 rounded-full blur-3xl pointer-events-none"></div>
      </section>

      {/* 5. Product Detail Modal (PDP) */}
      <ProductDetailModal
        product={activeProductModal}
        onClose={() => setActiveProductModal(null)}
      />

      {/* 6. Slide-out Cart Drawer */}
      <CartDrawer />

      {/* 7. Footer */}
      <Footer />
    </div>
  );
}
