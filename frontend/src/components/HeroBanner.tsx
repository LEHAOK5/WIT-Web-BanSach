'use client';

import React from 'react';
import Image from 'next/image';
import { ArrowRight, Sparkles } from 'lucide-react';

interface HeroBannerProps {
  onExploreClick?: () => void;
}

export default function HeroBanner({ onExploreClick }: HeroBannerProps) {
  return (
    <section className="relative bg-[#ECE5DB] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px] lg:min-h-[520px] items-center">
          
          {/* Left Text Content */}
          <div className="md:col-span-7 py-12 md:py-16 z-10 space-y-6">
            {/* Discount Badge */}
            <div className="inline-flex items-center gap-2 bg-[#E28A55] text-white text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Giảm đến 30%</span>
            </div>

            {/* Main Headline */}
            <div className="space-y-2">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-stone-900 tracking-tight uppercase font-serif leading-tight">
                BỘ SƯU TẬP<br />
                THU ĐÔNG 2026
              </h1>
              <p className="text-stone-700 text-base sm:text-lg max-w-xl leading-relaxed">
                Những thiết kế áo khoác blazer, áo len dệt kim và set đồ dạ ấm áp với tông màu trung tính sang trọng, nâng tầm phong cách quý ông hiện đại.
              </p>
            </div>

            {/* Action CTA Button */}
            <div className="pt-2">
              <button
                onClick={onExploreClick}
                className="inline-flex items-center gap-3 bg-stone-950 text-white font-bold text-sm sm:text-base px-8 py-3.5 rounded-full hover:bg-stone-800 transition transform hover:-translate-y-0.5 shadow-lg shadow-stone-900/10"
              >
                <span>MUA NGAY</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Slider Dots Indicator */}
            <div className="flex items-center space-x-2 pt-6">
              <span className="w-8 h-2 bg-stone-900 rounded-full transition-all"></span>
              <span className="w-2.5 h-2 bg-stone-400/80 rounded-full hover:bg-stone-600 cursor-pointer"></span>
              <span className="w-2.5 h-2 bg-stone-400/80 rounded-full hover:bg-stone-600 cursor-pointer"></span>
              <span className="w-2.5 h-2 bg-stone-400/80 rounded-full hover:bg-stone-600 cursor-pointer"></span>
            </div>
          </div>

          {/* Right Fashion Model Image */}
          <div className="md:col-span-5 relative h-80 sm:h-96 md:h-full flex items-end justify-center">
            <div className="relative w-full max-w-sm sm:max-w-md h-full min-h-[380px] md:min-h-[500px]">
              <img
                src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800"
                alt="Bộ sưu tập Thu Đông 2026 - Fashion Hub"
                className="w-full h-full object-cover object-top drop-shadow-2xl"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
