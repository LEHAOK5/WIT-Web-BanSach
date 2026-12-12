import { Injectable, NotFoundException } from '@nestjs/common';

export interface Coupon {
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minOrderValue: number;
  description: string;
  isActive: boolean;
}

@Injectable()
export class CouponsService {
  private coupons: Coupon[] = [
    {
      code: 'FASHIONHUB',
      type: 'PERCENT',
      value: 10,
      minOrderValue: 0,
      description: 'Giảm 10% cho đơn hàng đầu tiên chào mừng khách mới',
      isActive: true,
    },
    {
      code: 'GIAM10',
      type: 'PERCENT',
      value: 10,
      minOrderValue: 0,
      description: 'Giảm 10% toàn bộ giỏ hàng',
      isActive: true,
    },
    {
      code: 'FREESHIP',
      type: 'FIXED',
      value: 30000,
      minOrderValue: 300000,
      description: 'Miễn phí vận chuyển toàn quốc cho đơn từ 300.000 đ',
      isActive: true,
    },
  ];

  validateCoupon(code: string, subtotal: number = 0) {
    const cleanCode = code.trim().toUpperCase();
    const coupon = this.coupons.find((c) => c.code === cleanCode && c.isActive);

    if (!coupon) {
      throw new NotFoundException(`Mã giảm giá "${code}" không tồn tại hoặc đã hết hạn.`);
    }

    if (subtotal < coupon.minOrderValue) {
      return {
        valid: false,
        message: `Mã "${coupon.code}" chỉ áp dụng cho đơn hàng tối thiểu từ ${new Intl.NumberFormat('vi-VN').format(coupon.minOrderValue)} đ.`,
      };
    }

    let discountAmount = 0;
    if (coupon.type === 'PERCENT') {
      discountAmount = Math.round((subtotal * coupon.value) / 100);
    } else {
      discountAmount = coupon.value;
    }

    return {
      valid: true,
      couponCode: coupon.code,
      discountAmount,
      description: coupon.description,
      message: 'Áp dụng mã giảm giá thành công!',
    };
  }
}
