'use client';

import React, { useState } from 'react';
import {
  X,
  Trash2,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  QrCode,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { createOrderApi, generateVietQrApi, validateCouponApi } from '@/lib/api';
import { OrderRecord } from '@/types';

interface CartDrawerProps {
  onOrderCreated?: (orderCode: string) => void;
}

export default function CartDrawer({ onOrderCreated }: CartDrawerProps) {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    couponCode,
    discountAmount,
    setCoupon,
    removeCoupon,
    getTotalItems,
    getSubtotal,
    clearCart,
  } = useCartStore();

  const [inputCoupon, setInputCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [receiverName, setReceiverName] = useState('Nguyễn Văn A');
  const [receiverPhone, setReceiverPhone] = useState('0987654321');
  const [shippingAddress, setShippingAddress] = useState('123 Lê Văn Sỹ, Quận 3, TP.HCM');
  const [paymentMethod, setPaymentMethod] = useState<'VIETQR' | 'COD'>('VIETQR');

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copiedOrderCode, setCopiedOrderCode] = useState(false);

  if (!isOpen) return null;

  const totalItems = getTotalItems();
  const subtotal = getSubtotal();
  const freeshipThreshold = 500000;
  const isFreeship = subtotal >= freeshipThreshold;
  const shippingFee = isFreeship ? 0 : 30000;
  const effectiveDiscount = couponCode === 'FREESHIP' && isFreeship ? 0 : discountAmount;
  const finalTotal = Math.max(0, subtotal - effectiveDiscount + shippingFee);
  const remainingForFreeship = Math.max(0, freeshipThreshold - subtotal);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCoupon.trim()) return;
    setCouponLoading(true);
    setCouponMsg(null);
    try {
      const res = await validateCouponApi(inputCoupon, subtotal);
      if (res.valid && res.couponCode) {
        setCoupon(res.couponCode, res.discountAmount ?? 0);
        setCouponMsg({ text: res.message, error: false });
      } else {
        setCouponMsg({ text: res.message, error: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xác thực mã giảm giá.';
      setCouponMsg({ text: msg, error: true });
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCompleteOrder = async () => {
    setCheckoutError(null);
    if (!receiverName.trim() || !receiverPhone.trim() || !shippingAddress.trim()) {
      setCheckoutError('Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrderApi({
        receiverName: receiverName.trim(),
        receiverPhone: receiverPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMethod,
        couponCode: couponCode || undefined,
        items: items.map((item) => ({
          productId: item.productId,
          productName: item.name,
          color: item.color,
          size: item.size,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
      });

      let resolvedQr = order.qrCodeUrl || null;
      if (paymentMethod === 'VIETQR') {
        try {
          const qrRes = await generateVietQrApi(order.orderCode, order.finalAmount);
          if (qrRes.qrUrl) resolvedQr = qrRes.qrUrl;
        } catch {
          // Keep order.qrCodeUrl fallback from /orders response
        }
      }

      setCreatedOrder(order);
      setQrUrl(resolvedQr);
      onOrderCreated?.(order.orderCode);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo đơn hàng.';
      setCheckoutError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyOrderCode = async () => {
    if (!createdOrder) return;
    try {
      await navigator.clipboard.writeText(createdOrder.orderCode);
      setCopiedOrderCode(true);
      setTimeout(() => setCopiedOrderCode(false), 2000);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleCloseAll = () => {
    if (createdOrder) {
      clearCart();
    }
    setCreatedOrder(null);
    setQrUrl(null);
    setCheckoutError(null);
    closeCart();
  };

  return (
    <div
      onClick={handleCloseAll}
      className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-fadeIn"
    >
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
            type="button"
            onClick={handleCloseAll}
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
                Mua thêm <strong className="text-stone-950 font-bold">{formatPrice(remainingForFreeship)}</strong> để được{' '}
                <span className="text-[#C2410C] font-bold">FREESHIP</span>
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
                type="button"
                onClick={closeCart}
                className="inline-flex items-center gap-2 bg-stone-950 text-white text-xs font-bold px-6 py-2.5 rounded-full hover:bg-stone-800 transition"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="py-4 flex gap-4 items-start">
                <div className="w-20 h-24 bg-stone-100 rounded-lg overflow-hidden flex-shrink-0 border border-stone-200">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>

                <div className="flex-1 space-y-1">
                  <h4 className="font-semibold text-stone-900 text-sm leading-snug line-clamp-1">
                    {item.name}
                  </h4>
                  <p className="text-xs text-stone-500">
                    Màu: <span className="text-stone-800 font-medium">{item.color}</span> | Size:{' '}
                    <span className="text-stone-800 font-medium">{item.size}</span>
                  </p>
                  <div className="text-sm font-bold text-stone-900 pt-1">{formatPrice(item.price)}</div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center border border-stone-300 rounded-md overflow-hidden bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold text-xs"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-xs font-semibold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold text-xs"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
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

        {/* Footer Order Summary & Checkout */}
        {items.length > 0 && (
          <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-3 max-h-[58vh] overflow-y-auto">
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
                disabled={couponLoading}
                className="bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-xs font-bold px-4 py-2 rounded-lg transition"
              >
                {couponLoading ? 'Đang kiểm...' : 'Áp dụng'}
              </button>
            </form>

            {couponMsg && (
              <div className={`text-xs ${couponMsg.error ? 'text-red-600' : 'text-emerald-700 font-medium'}`}>
                {couponMsg.text}
              </div>
            )}

            {couponCode && (
              <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 p-2 rounded-md">
                <span>
                  Mã đã áp dụng: <strong>{couponCode}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setCouponMsg(null);
                  }}
                  className="text-emerald-900 hover:underline font-bold"
                >
                  Gỡ bỏ
                </button>
              </div>
            )}

            {/* Shipping Info & Payment Method */}
            <div className="space-y-2 border-t border-stone-200 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Họ tên người nhận"
                  className="text-xs border border-stone-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
                <input
                  type="tel"
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="Số điện thoại"
                  className="text-xs border border-stone-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
              </div>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Địa chỉ nhận hàng"
                className="w-full text-xs border border-stone-300 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('VIETQR')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    paymentMethod === 'VIETQR'
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-300'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Chuyển khoản VietQR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    paymentMethod === 'COD'
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-300'
                  }`}
                >
                  <span>Thanh toán COD</span>
                </button>
              </div>
            </div>

            {/* Calculations */}
            <div className="space-y-1 text-xs text-stone-600 border-t border-stone-200 pt-2.5">
              <div className="flex justify-between">
                <span>Tạm tính</span>
                <span className="font-semibold text-stone-900">{formatPrice(subtotal)}</span>
              </div>
              {effectiveDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Giảm giá</span>
                  <span>-{formatPrice(effectiveDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Phí vận chuyển</span>
                <span className="font-semibold text-stone-900">
                  {isFreeship ? <span className="text-emerald-700">Miễn phí</span> : '30.000 đ'}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-stone-950 pt-1.5 border-t border-stone-200">
                <span>Tổng tiền</span>
                <span className="text-xl text-[#C2410C]">{formatPrice(finalTotal)}</span>
              </div>
            </div>

            {checkoutError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                {checkoutError}
              </div>
            )}

            {/* Checkout CTA */}
            <button
              type="button"
              disabled={submitting}
              onClick={handleCompleteOrder}
              className="w-full bg-stone-950 hover:bg-stone-800 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl transition duration-200 flex items-center justify-center gap-2 shadow-lg"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>ĐANG XỬ LÝ ĐƠN HÀNG...</span>
                </>
              ) : (
                <>
                  <span>TIẾN HÀNH THANH TOÁN</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-1 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Cam kết bảo mật thông tin &amp; Hỗ trợ đổi trả 7 ngày</span>
              </div>
            </div>
          </div>
        )}

        {/* Checkout Success Overlay */}
        {createdOrder && (
          <div className="absolute inset-0 bg-white z-50 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="text-center pt-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-stone-900 font-serif">ĐẶT HÀNG THÀNH CÔNG!</h3>
                <div className="mt-2 inline-flex items-center gap-2 bg-stone-100 px-3 py-1.5 rounded-full text-xs">
                  <span className="text-stone-500">Mã đơn hàng:</span>
                  <strong className="text-stone-950">{createdOrder.orderCode}</strong>
                  <button
                    type="button"
                    onClick={handleCopyOrderCode}
                    className="text-stone-600 hover:text-stone-950"
                    title="Sao chép mã đơn"
                  >
                    {copiedOrderCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className="text-xs text-emerald-700 mt-2 font-medium">
                  Cảm ơn quý khách đã mua sắm tại FASHION HUB!
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
                <div className="text-xs text-stone-700 space-y-1">
                  <div>
                    Người nhận: <strong>{createdOrder.receiverName}</strong> ({createdOrder.receiverPhone})
                  </div>
                  <div>Địa chỉ: {createdOrder.shippingAddress}</div>
                  <div>
                    Trạng thái: <span className="font-bold text-amber-700">{createdOrder.orderStatus}</span> | Thanh
                    toán: <span className="font-bold">{createdOrder.paymentStatus}</span>
                  </div>
                </div>

                {createdOrder.paymentMethod === 'VIETQR' && qrUrl ? (
                  <div className="bg-white p-4 rounded-lg border border-stone-200 text-center space-y-2 mt-2">
                    <p className="text-xs text-stone-600 font-medium">
                      Quét mã VietQR qua ứng dụng ngân hàng để hoàn tất:
                    </p>
                    <div className="w-48 h-48 mx-auto border-2 border-stone-900 rounded-xl p-2 bg-white flex items-center justify-center">
                      <img src={qrUrl} alt="VietQR Code" className="w-full h-full object-contain" />
                    </div>
                    <div className="text-xs text-stone-700 space-y-0.5">
                      <div>
                        Số tiền: <strong className="text-red-600 font-extrabold">{formatPrice(createdOrder.finalAmount)}</strong>
                      </div>
                      <div>
                        Nội dung CK:{' '}
                        <strong className="bg-stone-100 px-1.5 py-0.5 rounded text-stone-900">
                          {createdOrder.orderCode}
                        </strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-xs leading-relaxed">
                    Bạn đã chọn thanh toán khi nhận hàng (COD) với tổng thanh toán{' '}
                    <strong>{formatPrice(createdOrder.finalAmount)}</strong>.
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseAll}
              className="w-full bg-stone-950 text-white font-bold py-3.5 rounded-xl hover:bg-stone-800 transition mt-6"
            >
              HOÀN TẤT &amp; QUAY VỀ TRANG CHỦ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
