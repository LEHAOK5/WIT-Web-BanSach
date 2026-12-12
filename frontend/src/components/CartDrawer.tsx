'use client';

import React, { useState } from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, QrCode, CheckCircle2 } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    couponCode,
    discountAmount,
    applyCoupon,
    removeCoupon,
    getTotalItems,
    getSubtotal,
    getFinalTotal,
    clearCart,
  } = useCartStore();

  const [inputCoupon, setInputCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [showCheckoutSuccess, setShowCheckoutSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'VIETQR' | 'COD'>('VIETQR');

  if (!isOpen) return null;

  const totalItems = getTotalItems();
  const subtotal = getSubtotal();
  const finalTotal = getFinalTotal();
  const freeshipThreshold = 500000;
  const isFreeship = subtotal >= freeshipThreshold;
  const remainingForFreeship = Math.max(0, freeshipThreshold - subtotal);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCoupon.trim()) return;
    const res = useCartStore.getState().applyCoupon(inputCoupon);
    setCouponMsg({ text: res.message, error: !res.success });
  };

  const handleCompleteOrder = () => {
    setShowCheckoutSuccess(true);
  };

  const handleCloseAll = () => {
    setShowCheckoutSuccess(false);
    clearCart();
    closeCart();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-fadeIn">
      <div
        className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between animate-slideLeft"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-stone-900" />
            <h2 className="text-lg font-bold text-stone-900 font-serif tracking-wide uppercase">
              Giỏ hàng của bạn ({totalItems} sản phẩm)
            </h2>
          </div>
          <button
            onClick={closeCart}
            className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-full transition"
            aria-label="Đóng giỏ hàng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="bg-[#FAF7F2] px-5 py-3 border-b border-stone-200 text-xs">
          {isFreeship ? (
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Chúc mừng! Bạn đã đủ điều kiện được MIỄN PHÍ VẬN CHUYỂN toàn quốc.</span>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="text-stone-700">
                Mua thêm <strong className="text-stone-950 font-bold">{formatPrice(remainingForFreeship)}</strong> để được <span className="text-[#C2410C] font-bold">FREESHIP</span>
              </div>
              <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#E28A55] h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (subtotal / freeshipThreshold) * 100)}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-stone-100">
          {items.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <div className="w-16 h-16 bg-stone-100 text-stone-400 rounded-full flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-stone-600 font-medium text-sm">Giỏ hàng của bạn đang trống</p>
              <button
                onClick={closeCart}
                className="inline-flex items-center gap-2 bg-stone-950 text-white text-xs font-bold px-6 py-2.5 rounded-full hover:bg-stone-800 transition"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="py-4 flex gap-4 items-start">
                {/* Thumbnail */}
                <div className="w-20 h-24 bg-stone-100 rounded-lg overflow-hidden flex-shrink-0 border border-stone-200">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>

                {/* Info & Counter */}
                <div className="flex-1 space-y-1">
                  <h4 className="font-semibold text-stone-900 text-sm leading-snug line-clamp-1">
                    {item.name}
                  </h4>
                  <p className="text-xs text-stone-500">
                    Màu: <span className="text-stone-800 font-medium">{item.color}</span> | Size: <span className="text-stone-800 font-medium">{item.size}</span>
                  </p>
                  <div className="text-sm font-bold text-stone-900 pt-1">
                    {formatPrice(item.price)}
                  </div>

                  {/* Quantity Controller & Remove */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center border border-stone-300 rounded-md overflow-hidden bg-white">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold text-xs"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-semibold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold text-xs"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-stone-400 hover:text-red-600 p-1 transition"
                      title="Xóa khỏi giỏ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Order Summary */}
        {items.length > 0 && (
          <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-4">
            {/* Coupon Code Input */}
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Nhập mã giảm giá (VD: FASHIONHUB)"
                value={inputCoupon}
                onChange={(e) => setInputCoupon(e.target.value)}
                className="flex-1 text-xs border border-stone-300 rounded-lg px-3 py-2 uppercase bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
              <button
                type="submit"
                className="bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition"
              >
                Áp dụng
              </button>
            </form>

            {couponMsg && (
              <div className={`text-xs ${couponMsg.error ? 'text-red-600' : 'text-emerald-700 font-medium'}`}>
                {couponMsg.text}
              </div>
            )}

            {couponCode && (
              <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 p-2 rounded-md">
                <span>Mã đã áp dụng: <strong>{couponCode}</strong></span>
                <button onClick={removeCoupon} className="text-emerald-900 hover:underline font-bold">Gỡ bỏ</button>
              </div>
            )}

            {/* Calculations */}
            <div className="space-y-1.5 text-xs text-stone-600 border-t border-stone-200 pt-3">
              <div className="flex justify-between">
                <span>Tạm tính</span>
                <span className="font-semibold text-stone-900">{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Giảm giá</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Phí vận chuyển</span>
                <span className="font-semibold text-stone-900">
                  {isFreeship ? <span className="text-emerald-700">Miễn phí</span> : '30.000 đ'}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-stone-950 pt-2 border-t border-stone-200">
                <span>Tổng tiền</span>
                <span className="text-xl text-[#C2410C]">
                  {formatPrice(finalTotal + (isFreeship ? 0 : 30000))}
                </span>
              </div>
            </div>

            {/* Checkout CTA */}
            <button
              onClick={handleCompleteOrder}
              className="w-full bg-stone-950 hover:bg-stone-800 text-white font-bold py-3.5 rounded-xl transition duration-200 flex items-center justify-center gap-2 shadow-lg"
            >
              <span>TIẾN HÀNH THANH TOÁN</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Security Guarantee & Payments accepted */}
            <div className="pt-2 text-center space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Cam kết bảo mật thông tin & Hỗ trợ đổi trả 7 ngày</span>
              </div>
              <div className="flex items-center justify-center gap-3 opacity-70">
                <span className="text-[10px] font-bold text-stone-400">CHẤP NHẬN:</span>
                <span className="text-[11px] font-bold text-blue-900">VISA</span>
                <span className="text-[11px] font-bold text-red-600">Mastercard</span>
                <span className="text-[11px] font-bold text-pink-600">MoMo</span>
                <span className="text-[11px] font-bold text-emerald-600">VietQR</span>
              </div>
            </div>
          </div>
        )}

        {/* Checkout Modal Overlay when user clicks Checkout */}
        {showCheckoutSuccess && (
          <div className="absolute inset-0 bg-white z-50 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-6">
              <div className="text-center pt-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-stone-900 font-serif">ĐẶT HÀNG THÀNH CÔNG!</h3>
                <p className="text-xs text-stone-500 mt-1">Mã đơn hàng: <strong className="text-stone-900">FH-{Date.now().toString().slice(-8)}</strong></p>
              </div>

              {/* Payment Method Selector */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
                <span className="text-xs font-bold text-stone-900 block">Chọn phương thức thanh toán:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPaymentMethod('VIETQR')}
                    className={`p-2.5 rounded-lg border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      paymentMethod === 'VIETQR' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-700'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Quét VietQR</span>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('COD')}
                    className={`p-2.5 rounded-lg border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      paymentMethod === 'COD' ? 'bg-stone-900 text-white border-stone-900' : 'bg-white text-stone-700'
                    }`}
                  >
                    <span>Thanh toán COD</span>
                  </button>
                </div>

                {paymentMethod === 'VIETQR' ? (
                  <div className="bg-white p-4 rounded-lg border border-stone-200 text-center space-y-2 mt-3">
                    <p className="text-xs text-stone-600 font-medium">Quét mã QR qua ứng dụng ngân hàng để hoàn tất:</p>
                    <div className="w-44 h-44 mx-auto border-2 border-stone-900 rounded-xl p-2 bg-white flex items-center justify-center">
                      {/* VietQR Dynamic Mock */}
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=2|99|076238235|FASHIONHUB|${finalTotal}|DonHangFashionHub`}
                        alt="VietQR Code"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="text-xs text-stone-700 space-y-0.5">
                      <div>Số tiền: <strong className="text-red-600 font-extrabold">{formatPrice(finalTotal)}</strong></div>
                      <div>Nội dung CK: <strong className="bg-stone-100 px-1 py-0.5 rounded text-stone-900">FH-{Date.now().toString().slice(-6)}</strong></div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-xs leading-relaxed">
                    Bạn đã chọn thanh toán khi nhận hàng (COD). Nhân viên chăm sóc khách hàng sẽ gọi điện xác nhận đơn và giao hàng trong 2-3 ngày làm việc.
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleCloseAll}
              className="w-full bg-stone-950 text-white font-bold py-3.5 rounded-xl hover:bg-stone-800 transition mt-6"
            >
              HOÀN TẤT & QUAY VỀ TRANG CHỦ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
