import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service.js';

export interface Coupon {
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  description: string;
  isActive: boolean;
}

interface CouponRow {
  id: string;
  code: string;
  discount_type: 'PERCENT' | 'FIXED';
  discount_value: string | number;
  min_order_value: string | number;
  max_discount: string | number | null;
  description: string | null;
  usage_limit: number;
  used_count: number;
  is_active: boolean;
  expired_at: Date | string;
}

@Injectable()
export class CouponsService {
  constructor(private readonly db: DatabaseService) {}

  async validateCoupon(code: string, subtotal: number = 0) {
    const cleanCode = code.trim().toUpperCase();
    const res = await this.db.query<CouponRow>(
      `
      SELECT id, code, discount_type, discount_value, min_order_value, max_discount, description, usage_limit, used_count, is_active, expired_at
      FROM coupons
      WHERE UPPER(code) = $1 AND is_active = TRUE
      LIMIT 1
      `,
      [cleanCode],
    );

    const coupon = res.rows[0];
    if (!coupon || new Date(coupon.expired_at) < new Date() || coupon.used_count >= coupon.usage_limit) {
      throw new NotFoundException(`Mã giảm giá "${code}" không tồn tại hoặc đã hết hạn.`);
    }

    const minOrderValue = Number(coupon.min_order_value);
    if (subtotal < minOrderValue) {
      return {
        valid: false,
        message: `Mã "${coupon.code}" chỉ áp dụng cho đơn hàng tối thiểu từ ${new Intl.NumberFormat('vi-VN').format(minOrderValue)} đ.`,
      };
    }

    const discountValue = Number(coupon.discount_value);
    let discountAmount =
      coupon.discount_type === 'PERCENT' ? Math.round((subtotal * discountValue) / 100) : discountValue;

    if (coupon.max_discount !== null && coupon.max_discount !== undefined) {
      discountAmount = Math.min(discountAmount, Number(coupon.max_discount));
    }

    return {
      valid: true,
      couponCode: coupon.code,
      discountAmount,
      description: coupon.description ?? '',
      message: 'Áp dụng mã giảm giá thành công!',
    };
  }
}
