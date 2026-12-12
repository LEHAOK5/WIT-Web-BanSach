import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { PaymentService, SePayWebhookDto } from './payment.service.js';

@ApiTags('Cổng thanh toán & Webhook (VietQR)')
@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('vietqr/generate')
  @ApiOperation({ summary: 'Tạo mã VietQR động theo mã đơn hàng và số tiền' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        orderCode: { type: 'string', example: 'FH-20261120-891' },
        amount: { type: 'number', example: 858000 },
      },
      required: ['orderCode', 'amount'],
    },
  })
  @ApiResponse({ status: 200, description: 'Tạo mã VietQR thành công' })
  generateQr(@Body() body: { orderCode: string; amount: number }) {
    return this.paymentService.generateVietQr(body);
  }

  @Post('webhook/sepay')
  @ApiOperation({ summary: 'Webhook tự động khớp tiền chuyển khoản từ SePay/Casso' })
  @ApiResponse({ status: 200, description: 'Xử lý Webhook thành công' })
  handleWebhook(@Body() payload: SePayWebhookDto) {
    return this.paymentService.handleSepayWebhook(payload);
  }
}
