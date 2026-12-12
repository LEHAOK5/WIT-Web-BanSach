import crypto from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service.js';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/create-order.dto.js';

export interface OrderRecord {
  id: string;
  orderCode: string;
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: 'UNPAID' | 'PAID' | 'REFUNDED';
  orderStatus: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  couponCode?: string;
  items: any[];
  qrCodeUrl?: string;
  createdAt: string;
  updatedAt: string;
}

interface OrderRow {
  id: string;
  order_code: string;
  receiver_name: string;
  receiver_phone: string;
  shipping_address: string;
  payment_method: string;
  payment_status: 'UNPAID' | 'PAID' | 'REFUNDED';
  order_status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
  subtotal_amount: string | number;
  discount_amount: string | number;
  shipping_fee: string | number;
  final_amount: string | number;
  coupon_code: string | null;
  qr_code_url: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  variant_info: string;
  color: string | null;
  size: string | null;
  image_url: string | null;
  unit_price: string | number;
  quantity: number;
}

interface CouponLookupRow {
  id: string;
  code: string;
  discount_type: 'PERCENT' | 'FIXED';
  discount_value: string | number;
  min_order_value: string | number;
  max_discount: string | number | null;
  usage_limit: number;
  used_count: number;
  expired_at: Date | string;
}

@Injectable()
export class OrdersService {
  constructor(private readonly db: DatabaseService) {}

  async create(dto: CreateOrderDto): Promise<OrderRecord> {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Đơn hàng phải có ít nhất 01 sản phẩm.');
    }

    const subtotal = dto.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const paymentMethod = (dto.paymentMethod || 'VIETQR').toUpperCase();
    const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const orderCode = `FH-${Date.now().toString().slice(-6)}-${randomSuffix}`;

    await this.db.transaction(async (client) => {
      let couponId: string | null = null;
      let appliedCouponCode: string | null = null;
      let discountAmount = 0;

      if (dto.couponCode?.trim()) {
        const cleanCode = dto.couponCode.trim().toUpperCase();
        const couponRes = await client.query<CouponLookupRow>(
          `
          SELECT id, code, discount_type, discount_value, min_order_value, max_discount, usage_limit, used_count, expired_at
          FROM coupons
          WHERE UPPER(code) = $1 AND is_active = TRUE
          LIMIT 1
          `,
          [cleanCode],
        );

        const coupon = couponRes.rows[0];
        if (
          coupon &&
          new Date(coupon.expired_at) >= new Date() &&
          coupon.used_count < coupon.usage_limit &&
          subtotal >= Number(coupon.min_order_value)
        ) {
          couponId = coupon.id;
          appliedCouponCode = coupon.code;
          const val = Number(coupon.discount_value);
          discountAmount =
            coupon.discount_type === 'PERCENT' ? Math.round((subtotal * val) / 100) : val;
          if (coupon.max_discount !== null && coupon.max_discount !== undefined) {
            discountAmount = Math.min(discountAmount, Number(coupon.max_discount));
          }
          await client.query(`UPDATE coupons SET used_count = used_count + 1 WHERE id = $1`, [coupon.id]);
        }
      }

      const isFreeship = subtotal >= 500000;
      const shippingFee = isFreeship ? 0 : 30000;
      if (appliedCouponCode === 'FREESHIP' && isFreeship) {
        discountAmount = 0;
      }
      const finalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

      const qrData = `2|99|076238235|FASHIONHUB|${finalAmount}|${orderCode}`;
      const qrCodeUrl =
        paymentMethod === 'VIETQR'
          ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`
          : null;

      await client.query(
        `
        INSERT INTO orders (
          id, order_code, receiver_name, receiver_phone, shipping_address,
          subtotal_amount, shipping_fee, discount_amount, final_amount,
          payment_method, payment_status, order_status, coupon_id, coupon_code, qr_code_url
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'UNPAID', 'PENDING', $11, $12, $13)
        `,
        [
          orderId,
          orderCode,
          dto.receiverName,
          dto.receiverPhone,
          dto.shippingAddress,
          subtotal,
          shippingFee,
          discountAmount,
          finalAmount,
          paymentMethod,
          couponId,
          appliedCouponCode ?? dto.couponCode?.trim().toUpperCase() ?? null,
          qrCodeUrl,
        ],
      );

      const productIds = Array.from(new Set(dto.items.map((item) => item.productId)));
      const existingProductsRes = await client.query<{ id: string }>(
        `SELECT id FROM products WHERE id = ANY($1::text[])`,
        [productIds],
      );
      const validProductIds = new Set(existingProductsRes.rows.map((r) => r.id));

      for (const item of dto.items) {
        const itemId = `oi-${crypto.randomUUID().slice(0, 8)}`;
        const linkedProductId = validProductIds.has(item.productId) ? item.productId : null;
        await client.query(
          `
          INSERT INTO order_items (
            id, order_id, product_id, product_name, variant_info, color, size, image_url, unit_price, quantity
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          `,
          [
            itemId,
            orderId,
            linkedProductId,
            item.productName,
            `${item.color} / ${item.size}`,
            item.color,
            item.size,
            item.image ?? null,
            item.price,
            item.quantity,
          ],
        );
      }

      const paymentId = `pay-${crypto.randomUUID().slice(0, 8)}`;
      await client.query(
        `
        INSERT INTO payments (id, order_id, gateway, amount, status)
        VALUES ($1, $2, $3, $4, 'PENDING')
        `,
        [paymentId, orderId, paymentMethod, finalAmount],
      );
    });

    return this.findByCode(orderCode);
  }

  async findAll(): Promise<OrderRecord[]> {
    const res = await this.db.query<OrderRow>(`
      SELECT
        id, order_code, receiver_name, receiver_phone, shipping_address,
        payment_method, payment_status, order_status,
        subtotal_amount, discount_amount, shipping_fee, final_amount,
        coupon_code, qr_code_url, created_at, updated_at
      FROM orders
      ORDER BY created_at DESC
    `);

    const itemsByOrder = await this.loadOrderItemsMap(res.rows.map((r) => r.id));
    return res.rows.map((row) => this.mapOrder(row, itemsByOrder.get(row.id) ?? []));
  }

  async findByCode(orderCode: string): Promise<OrderRecord> {
    const res = await this.db.query<OrderRow>(
      `
      SELECT
        id, order_code, receiver_name, receiver_phone, shipping_address,
        payment_method, payment_status, order_status,
        subtotal_amount, discount_amount, shipping_fee, final_amount,
        coupon_code, qr_code_url, created_at, updated_at
      FROM orders
      WHERE order_code = $1 OR id = $1
      LIMIT 1
      `,
      [orderCode],
    );

    const row = res.rows[0];
    if (!row) {
      throw new NotFoundException(`Không tìm thấy đơn hàng với mã: ${orderCode}`);
    }

    const itemsByOrder = await this.loadOrderItemsMap([row.id]);
    return this.mapOrder(row, itemsByOrder.get(row.id) ?? []);
  }

  async updateStatus(orderCodeOrId: string, dto: UpdateOrderStatusDto): Promise<OrderRecord> {
    const existing = await this.findByCode(orderCodeOrId);
    const nextPaymentStatus = dto.status === 'COMPLETED' ? 'PAID' : existing.paymentStatus;

    await this.db.query(
      `
      UPDATE orders
      SET order_status = $1, payment_status = $2, updated_at = NOW()
      WHERE id = $3
      `,
      [dto.status, nextPaymentStatus, existing.id],
    );

    return this.findByCode(existing.id);
  }

  async markPaidByWebhook(
    orderCode: string,
    transactionId: string,
    rawPayload?: unknown,
  ): Promise<OrderRecord> {
    const existing = await this.findByCode(orderCode);

    await this.db.transaction(async (client) => {
      await client.query(
        `
        UPDATE orders
        SET payment_status = 'PAID', order_status = 'CONFIRMED', updated_at = NOW()
        WHERE id = $1
        `,
        [existing.id],
      );

      await client.query(
        `
        INSERT INTO payments (id, order_id, gateway, amount, transaction_code, status, raw_webhook_payload, paid_at)
        VALUES ($1, $2, 'VIETQR', $3, $4, 'SUCCESS', $5::jsonb, NOW())
        ON CONFLICT (order_id) DO UPDATE SET
          transaction_code = EXCLUDED.transaction_code,
          status = 'SUCCESS',
          raw_webhook_payload = EXCLUDED.raw_webhook_payload,
          paid_at = NOW()
        `,
        [
          `pay-${crypto.randomUUID().slice(0, 8)}`,
          existing.id,
          existing.finalAmount,
          transactionId,
          rawPayload ? JSON.stringify(rawPayload) : null,
        ],
      );
    });

    return this.findByCode(existing.id);
  }

  private async loadOrderItemsMap(orderIds: string[]): Promise<Map<string, any[]>> {
    const map = new Map<string, any[]>();
    if (orderIds.length === 0) {
      return map;
    }

    const res = await this.db.query<OrderItemRow>(
      `
      SELECT id, order_id, product_id, product_name, variant_info, color, size, image_url, unit_price, quantity
      FROM order_items
      WHERE order_id = ANY($1::text[])
      ORDER BY id ASC
      `,
      [orderIds],
    );

    for (const item of res.rows) {
      const list = map.get(item.order_id) ?? [];
      list.push({
        productId: item.product_id ?? undefined,
        productName: item.product_name,
        color: item.color ?? item.variant_info.split(' / ')[0] ?? '',
        size: item.size ?? item.variant_info.split(' / ')[1] ?? '',
        price: Number(item.unit_price),
        quantity: Number(item.quantity),
        image: item.image_url ?? undefined,
      });
      map.set(item.order_id, list);
    }

    return map;
  }

  private mapOrder(row: OrderRow, items: any[]): OrderRecord {
    return {
      id: row.id,
      orderCode: row.order_code,
      receiverName: row.receiver_name,
      receiverPhone: row.receiver_phone,
      shippingAddress: row.shipping_address,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      orderStatus: row.order_status,
      subtotal: Number(row.subtotal_amount),
      discountAmount: Number(row.discount_amount),
      shippingFee: Number(row.shipping_fee),
      finalAmount: Number(row.final_amount),
      couponCode: row.coupon_code ?? undefined,
      items,
      qrCodeUrl: row.qr_code_url ?? undefined,
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      updatedAt:
        row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }
}
