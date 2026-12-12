'use client';

import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface HeroBannerProps {
  onExploreClick?: () => void;
}

const SLIDES = [
  {
    badge: 'Giảm đến 30%',
    titleLine1: 'BỘ SƯU TẬP',
    titleLine2: 'THU ĐÔNG 2026',
    subtitle:
      'Những thiết kế áo khoác blazer, áo len dệt kim và set đồ dạ ấm áp với tông màu trung tính sang trọng, nâng tầm phong cách quý ông hiện đại.',
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800',
  },
  {
    badge: 'Mới ra mắt',
    titleLine1: 'PHONG CÁCH',
    titleLine2: 'TỐI GIẢN ĐƯƠNG ĐẠI',
    subtitle:
      'Chất liệu cao cấp tuyển chọn, phom dáng đứng chuẩn mực giúp tự tin từ văn phòng đến dạo phố cuối tuần.',
    image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=800',
  },
  {
    badge: 'Freeship từ 500k',
    titleLine1: 'ƯU ĐÃI',
    titleLine2: 'KHÁCH HÀNG MỚI',
    subtitle:
      'Nhập mã FASHIONHUB để giảm ngay 10% đơn hàng đầu tiên và trải nghiệm thanh toán VietQR tự động khớp đơn.',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800',
  },
];

export default function HeroBanner({ onExploreClick }: HeroBannerProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const slide = SLIDES[activeSlide];

  return (
    <section className="relative bg-[#ECE5DB] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px] lg:min-h-[520px] items-center">
          <div className="md:col-span-7 py-12 md:py-16 z-10 space-y-6">
            <div className="inline-flex items-center gap-2 bg-[#E28A55] text-white text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{slide.badge}</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-stone-900 tracking-tight uppercase font-serif leading-tight">
                {slide.titleLine1}
                <br />
                {slide.titleLine2}
              </h1>
              <p className="text-stone-700 text-base sm:text-lg max-w-xl leading-relaxed">
                {slide.subtitle}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center gap-3 bg-stone-950 text-white font-bold text-sm sm:text-base px-8 py-3.5 rounded-full hover:bg-stone-800 transition transform hover:-translate-y-0.5 shadow-lg shadow-stone-900/10"
              >
                <span>MUA NGAY</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center space-x-2 pt-6">
              {SLIDES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-2 rounded-full transition-all ${
                    activeSlide === idx ? 'w-8 bg-stone-900' : 'w-2.5 bg-stone-400/80 hover:bg-stone-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="md:col-span-5 relative h-80 sm:h-96 md:h-full flex items-end justify-center">
            <div className="relative w-full max-w-sm sm:max-w-md h-full min-h-[380px] md:min-h-[500px]">
              <img
                src={slide.image}
                alt={`${slide.titleLine1} ${slide.titleLine2} - Fashion Hub`}
                className="w-full h-full object-cover object-top drop-shadow-2xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
