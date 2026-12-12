'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, User, Heart, ShoppingBag, Menu, X, ChevronDown } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';

export default function Header() {
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { openCart, getTotalItems } = useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalItems = mounted ? getTotalItems() : 0;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-stone-200">
      {/* Top Announcement Bar */}
      <div className="bg-stone-900 text-stone-200 text-xs py-2 px-4 text-center tracking-wide flex justify-between items-center max-w-7xl mx-auto">
        <span className="hidden sm:inline">📞 Hotline: <strong className="text-white">(076) 238 235</strong></span>
        <span className="mx-auto sm:mx-0">🎉 Miễn phí vận chuyển cho đơn hàng từ <strong>500.000 đ</strong> | Nhập mã <strong>FASHIONHUB</strong> giảm 10%</span>
        <span className="hidden sm:inline">Hỗ trợ 24/7</span>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-stone-700 hover:text-black"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Brand Logo */}
          <Link href="/" className="flex-shrink-0 flex items-center">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-widest text-stone-950 font-serif">
              FASHION HUB
            </span>
          </Link>

          {/* Smart Search Bar */}
          <div className="hidden md:flex flex-1 max-w-lg mx-6">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm, áo khoác blazer, quần tây..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-stone-100/80 border border-stone-300 rounded-full py-2.5 pl-5 pr-12 text-sm text-stone-900 placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white transition"
              />
              <button
                type="button"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-stone-900 text-white p-2 rounded-full hover:bg-stone-800 transition"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center space-x-2 sm:space-x-6 text-stone-700">
            {/* Account */}
            <button className="flex items-center gap-1.5 text-xs sm:text-sm hover:text-stone-950 transition p-1">
              <User className="w-5 h-5 sm:w-6 sm:h-6 text-stone-800" />
              <span className="hidden lg:inline font-medium">Tài khoản</span>
            </button>

            {/* Wishlist */}
            <button className="flex items-center gap-1.5 text-xs sm:text-sm hover:text-stone-950 transition p-1">
              <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-stone-800" />
              <span className="hidden lg:inline font-medium">Yêu thích</span>
            </button>

            {/* Cart Button */}
            <button
              onClick={openCart}
              className="flex items-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-900 px-3 sm:px-4 py-2 rounded-full transition relative font-medium text-xs sm:text-sm"
              aria-label="Open Cart"
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5 text-stone-900" />
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                    {totalItems}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline">Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="bg-stone-900 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Categories Bar */}
        <nav className="hidden md:flex items-center justify-start space-x-8 py-3 text-sm font-medium text-stone-800 border-t border-stone-100">
          <Link href="#do-nam" className="flex items-center gap-1 hover:text-stone-950 hover:underline underline-offset-8 transition">
            Nam <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
          </Link>
          <Link href="#do-nu" className="flex items-center gap-1 hover:text-stone-950 hover:underline underline-offset-8 transition">
            Nữ <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
          </Link>
          <Link href="#phu-kien" className="flex items-center gap-1 hover:text-stone-950 hover:underline underline-offset-8 transition">
            Phụ kiện <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
          </Link>
          <Link href="#bo-mac-nha" className="hover:text-stone-950 hover:underline underline-offset-8 transition">
            Bộ mặc nhà
          </Link>
          <Link href="#thu-dong" className="text-amber-700 font-semibold hover:text-amber-800 transition">
            ✨ Bộ sưu tập mới 2026
          </Link>
          <Link href="#sale" className="text-red-600 font-bold hover:text-red-700 transition">
            🔥 Flash Sale - Giảm 30%
          </Link>
        </nav>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-white px-4 pt-3 pb-6 space-y-4">
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm..."
              className="w-full bg-stone-100 border border-stone-300 rounded-full py-2 pl-4 pr-10 text-sm"
            />
            <Search className="w-4 h-4 text-stone-500 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
          <div className="flex flex-col space-y-3 font-medium text-stone-800 text-sm">
            <Link href="#do-nam" onClick={() => setMobileMenuOpen(false)}>Thời trang Nam</Link>
            <Link href="#do-nu" onClick={() => setMobileMenuOpen(false)}>Thời trang Nữ</Link>
            <Link href="#phu-kien" onClick={() => setMobileMenuOpen(false)}>Phụ kiện thời trang</Link>
            <Link href="#bo-mac-nha" onClick={() => setMobileMenuOpen(false)}>Bộ mặc nhà</Link>
            <Link href="#thu-dong" onClick={() => setMobileMenuOpen(false)} className="text-amber-700 font-semibold">
              Bộ sưu tập Thu Đông 2026
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
