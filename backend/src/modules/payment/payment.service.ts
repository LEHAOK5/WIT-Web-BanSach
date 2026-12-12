import { BadRequestException, Injectable } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrdersService } from '../orders/orders.service.js';

export interface VietQrRequest {
  orderCode: string;
  amount: number;
  bankAccount?: string;
  bankCode?: string;
}

export class SePayWebhookDto {
  @ApiProperty({ example: 123456 })
  id: number;

  @ApiProperty({ example: 'MBBank' })
  gateway: string;

  @ApiProperty({ example: '2026-11-20 19:30:00' })
  transactionDate: string;

  @ApiProperty({ example: '076238235' })
  accountNumber: string;

  @ApiPropertyOptional({ example: '' })
  subAccount?: string;

  @ApiProperty({ example: 858000, description: 'Số tiền chuyển khoản vào' })
  amountIn: number;

  @ApiProperty({ example: 0 })
  amountOut: number;

  @ApiProperty({ example: 12500000 })
  accumulated: number;

  @ApiPropertyOptional({ example: 'FH-891' })
  code?: string;

  @ApiProperty({ example: 'FH-20261120-891 chuyen khoan', description: 'Nội dung chuyển khoản' })
  content: string;

  @ApiProperty({ example: 'FT26112089123' })
  referenceCode: string;

  @ApiProperty({ example: 'Thanh toan don hang' })
  description: string;
}

@Injectable()
export class PaymentService {
  constructor(private readonly ordersService: OrdersService) {}

  generateVietQr(req: VietQrRequest) {
    const bankAccount = req.bankAccount || '076238235';
    const bankCode = req.bankCode || 'MB'; // MB Bank
    const template = 'compact2';

    // Standard VietQR QuickLink format
    const quickLinkUrl = `https://img.vietqr.io/image/${bankCode}-${bankAccount}-${template}.png?amount=${req.amount}&addInfo=${encodeURIComponent(req.orderCode)}&accountName=FASHION%20HUB`;

    return {
      success: true,
      orderCode: req.orderCode,
      amount: req.amount,
      qrUrl: quickLinkUrl,
      instruction: `Vui lòng quét mã QR qua ứng dụng ngân hàng bất kỳ. Giữ nguyên nội dung chuyển khoản "${req.orderCode}" để hệ thống tự động khớp đơn trong 3-5 giây.`,
    };
  }

  async handleSepayWebhook(payload: SePayWebhookDto) {
    if (!payload.content) {
      throw new BadRequestException('Webhook payload thiếu nội dung chuyển khoản.');
    }

    // Extract OrderCode from content (e.g., FH-20261120-891)
    const match = payload.content.match(/FH-[A-Za-z0-9-]+/i);
    if (!match) {
      return {
        success: false,
        message: 'Không tìm thấy mã đơn hàng Fashion Hub trong nội dung giao dịch.',
      };
    }

    const orderCode = match[0].toUpperCase();
    try {
      const updatedOrder = await this.ordersService.markPaidByWebhook(
        orderCode,
        payload.referenceCode || String(payload.id),
        payload,
      );
      return {
        success: true,
        message: `Đã tự động khớp thanh toán thành công cho đơn hàng: ${orderCode}`,
        order: updatedOrder,
      };
    } catch (error: any) {
      const errMsg = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        message: `Lỗi khi cập nhật đơn hàng: ${errMsg}`,
      };
    }
  }
}
