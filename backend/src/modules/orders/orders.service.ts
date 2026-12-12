import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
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

@Injectable()
export class OrdersService {
  private orders: OrderRecord[] = [
    {
      id: 'ord-1',
      orderCode: 'FH-20261120-891',
      receiverName: 'Nguyễn Văn A',
      receiverPhone: '0987654321',
      shippingAddress: 'Số 123 Đường Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội',
      paymentMethod: 'VIETQR',
      paymentStatus: 'PAID',
      orderStatus: 'CONFIRMED',
      subtotal: 858000,
      discountAmount: 0,
      shippingFee: 0,
      finalAmount: 858000,
      couponCode: 'FASHIONHUB',
      items: [
        {
          productId: 'prod-1',
          productName: 'Áo khoác Blazer Classic Nam',
          color: 'Be',
          size: 'L',
          price: 459000,
          quantity: 1,
        },
        {
          productId: 'prod-2',
          productName: 'Quần tây baggy nam',
          color: 'Đen',
          size: 'L',
          price: 399000,
          quantity: 1,
        },
      ],
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=VietQR_FH-20261120-891',
      createdAt: '2026-11-20T14:30:00Z',
      updatedAt: '2026-11-20T14:35:00Z',
    },
  ];

  create(dto: CreateOrderDto): OrderRecord {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Đơn hàng phải có ít nhất 01 sản phẩm.');
    }

    const subtotal = dto.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    // Apply Coupon discount
    let discountAmount = 0;
    if (dto.couponCode) {
      const code = dto.couponCode.trim().toUpperCase();
      if (code === 'FASHIONHUB' || code === 'GIAM10') {
        discountAmount = Math.round(subtotal * 0.1);
      } else if (code === 'FREESHIP') {
        discountAmount = 30000;
      }
    }

    // Shipping fee (Free if >= 500,000 VND)
    const isFreeship = subtotal >= 500000 || dto.couponCode?.toUpperCase() === 'FREESHIP';
    const shippingFee = isFreeship ? 0 : 30000;
    const finalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const orderCode = `FH-${Date.now().toString().slice(-6)}-${randomSuffix}`;
    const paymentMethod = dto.paymentMethod || 'VIETQR';

    // Generate VietQR dynamic code URL
    const qrData = `2|99|076238235|FASHIONHUB|${finalAmount}|${orderCode}`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrData)}`;

    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderCode,
      receiverName: dto.receiverName,
      receiverPhone: dto.receiverPhone,
      shippingAddress: dto.shippingAddress,
      paymentMethod,
      paymentStatus: 'UNPAID',
      orderStatus: 'PENDING',
      subtotal,
      discountAmount,
      shippingFee,
      finalAmount,
      couponCode: dto.couponCode,
      items: dto.items,
      qrCodeUrl: paymentMethod === 'VIETQR' ? qrCodeUrl : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.orders.unshift(newOrder);
    return newOrder;
  }

  findAll(): OrderRecord[] {
    return this.orders;
  }

  findByCode(orderCode: string): OrderRecord {
    const order = this.orders.find((o) => o.orderCode === orderCode || o.id === orderCode);
    if (!order) {
      throw new NotFoundException(`Không tìm thấy đơn hàng với mã: ${orderCode}`);
    }
    return order;
  }

  updateStatus(orderCodeOrId: string, dto: UpdateOrderStatusDto): OrderRecord {
    const order = this.findByCode(orderCodeOrId);
    order.orderStatus = dto.status as any;
    if (dto.status === 'COMPLETED') {
      order.paymentStatus = 'PAID';
    }
    order.updatedAt = new Date().toISOString();
    return order;
  }

  markPaidByWebhook(orderCode: string, transactionId: string): OrderRecord {
    const order = this.findByCode(orderCode);
    order.paymentStatus = 'PAID';
    order.orderStatus = 'CONFIRMED';
    order.updatedAt = new Date().toISOString();
    return order;
  }
}
