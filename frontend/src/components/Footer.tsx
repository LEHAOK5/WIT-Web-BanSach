'use client';

import React, { useState } from 'react';
import { ArrowRight, Phone, Mail, MapPin, Check } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="bg-stone-950 text-stone-300 pt-16 pb-12 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-stone-800">
          
          {/* Col 1: Brand & Contact Info */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-2xl font-extrabold tracking-widest text-white font-serif">
              FASHION HUB
            </h3>
            <p className="text-stone-400 text-xs sm:text-sm leading-relaxed max-w-sm">
              Thương hiệu thời trang tối giản đương đại. Tinh tế trong từng đường kim mũi chỉ, mang lại phong thái tự tin và đẳng cấp.
            </p>
            <div className="space-y-2 pt-2 text-xs text-stone-300">
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E28A55] flex-shrink-0" />
                <span>Hotline: <strong className="text-white">(076) 238 235</strong> (8:00 - 22:00)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#E28A55] flex-shrink-0" />
                <span>Email: contact@fashionhub.com</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#E28A55] flex-shrink-0" />
                <span>Hà Nội: 123 Cầu Giấy | TP.HCM: 456 Lê Văn Sỹ</span>
              </div>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wide uppercase">
              Liên kết nhanh
            </h4>
            <ul className="space-y-2 text-xs text-stone-400">
              <li><a href="#" className="hover:text-white transition">Về chúng tôi</a></li>
              <li><a href="#" className="hover:text-white transition">Hệ thống cửa hàng</a></li>
              <li><a href="#" className="hover:text-white transition">Hướng dẫn chọn size</a></li>
              <li><a href="#" className="hover:text-white transition">Chính sách đổi trả 7 ngày</a></li>
              <li><a href="#" className="hover:text-white transition">Chính sách bảo mật</a></li>
            </ul>
          </div>

          {/* Col 3: Payment Methods */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wide uppercase">
              Phương thức thanh toán
            </h4>
            <p className="text-xs text-stone-400 leading-relaxed">
              Hỗ trợ đa dạng các hình thức thanh toán an toàn, bảo mật tiêu chuẩn quốc tế:
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1 max-w-[220px]">
              <div className="bg-white/10 hover:bg-white/20 p-2 rounded text-center text-[11px] font-bold text-white transition">VISA</div>
              <div className="bg-white/10 hover:bg-white/20 p-2 rounded text-center text-[11px] font-bold text-white transition">Master</div>
              <div className="bg-pink-900/40 border border-pink-700/50 p-2 rounded text-center text-[11px] font-bold text-pink-300">MoMo</div>
              <div className="bg-blue-900/40 border border-blue-700/50 p-2 rounded text-center text-[11px] font-bold text-blue-300">VNPay</div>
              <div className="bg-emerald-900/40 border border-emerald-700/50 p-2 rounded text-center text-[11px] font-bold text-emerald-300">VietQR</div>
              <div className="bg-amber-900/40 border border-amber-700/50 p-2 rounded text-center text-[11px] font-bold text-amber-300">COD</div>
            </div>
          </div>

          {/* Col 4: Newsletter */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wide uppercase">
              Đăng ký nhận bản tin
            </h4>
            <p className="text-xs text-stone-400 leading-relaxed">
              Nhận voucher <strong>100.000 đ</strong> cho đơn hàng đầu tiên và thông tin ưu đãi sớm nhất.
            </p>
            {subscribed ? (
              <div className="flex items-center gap-2 bg-emerald-900/50 text-emerald-300 p-2.5 rounded-lg text-xs">
                <Check className="w-4 h-4" />
                <span>Cảm ơn bạn đã đăng ký nhận tin!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex">
                <input
                  type="email"
                  required
                  placeholder="Nhập email của bạn..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-stone-900 border border-stone-800 rounded-l-lg px-3 py-2 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-stone-600"
                />
                <button
                  type="submit"
                  className="bg-[#E28A55] hover:bg-[#c97443] text-white px-3.5 py-2 rounded-r-lg text-xs font-bold transition flex items-center justify-center"
                  aria-label="Gửi đăng ký"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-4">
          <div>
            © 2026 FASHION HUB Inc. All rights reserved. Thiết kế chuẩn đặc tả báo cáo đồ án.
          </div>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-stone-300">Điều khoản sử dụng</a>
            <a href="#" className="hover:text-stone-300">Chính sách bảo mật</a>
            <a href="#" className="hover:text-stone-300">Hỗ trợ kỹ thuật</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
