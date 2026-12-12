'use client';

import React, { useState } from 'react';
import { X, Search, Loader2, PackageCheck } from 'lucide-react';
import { fetchOrderByCodeApi } from '@/lib/api';
import { OrderRecord } from '@/types';

interface OrderLookupModalProps {
  isOpen: boolean;
  initialOrderCode?: string;
  onClose: () => void;
}

export default function OrderLookupModal({
  isOpen,
  initialOrderCode = 'FH-20261120-891',
  onClose,
}: OrderLookupModalProps) {
  const [code, setCode] = useState(initialOrderCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);

  if (!isOpen) return null;

  const formatPrice = (price: number) => new Intl.NumberFormat('vi-VN').format(price) + ' đ';

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const data = await fetchOrderByCodeApi(code);
      setOrder(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tìm thấy đơn hàng.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-stone-900" />
            <h3 className="font-bold text-base text-stone-900 font-serif">
              Tra cứu đơn hàng
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Nhập mã đơn hàng (VD: FH-20261120-891)"
            className="flex-1 text-sm border border-stone-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-stone-900"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-stone-950 hover:bg-stone-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Tra cứu</span>
          </button>
        </form>

        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {error}
          </div>
        )}

        {order && (
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-stone-200 pb-2">
              <strong className="text-sm text-stone-950">{order.orderCode}</strong>
              <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">
                {order.orderStatus} • {order.paymentStatus}
              </span>
            </div>
            <div className="space-y-1 text-stone-700">
              <div>
                Người nhận: <strong>{order.receiverName}</strong> ({order.receiverPhone})
              </div>
              <div>Địa chỉ: {order.shippingAddress}</div>
              <div>Phương thức: {order.paymentMethod}</div>
            </div>
            <div className="border-t border-stone-200 pt-2 space-y-1">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-stone-700">
                  <span>
                    {item.productName} ({item.color}/{item.size}) x{item.quantity}
                  </span>
                  <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold text-stone-950">
              <span>Tổng thanh toán</span>
              <span className="text-[#C2410C]">{formatPrice(order.finalAmount)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
