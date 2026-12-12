import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { CouponsService } from './coupons.service.js';

@ApiTags('Mã giảm giá & Khuyến mãi (Coupons)')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Get('validate')
  @ApiOperation({ summary: 'Kiểm tra tính hợp lệ và tính số tiền giảm của mã voucher' })
  @ApiQuery({ name: 'code', example: 'FASHIONHUB', description: 'Mã giảm giá khách nhập' })
  @ApiQuery({ name: 'subtotal', example: 500000, required: false, description: 'Tạm tính tiền hàng' })
  @ApiResponse({ status: 200, description: 'Kết quả kiểm tra voucher' })
  @ApiResponse({ status: 404, description: 'Mã không tồn tại' })
  validate(@Query('code') code: string, @Query('subtotal') subtotal?: number) {
    return this.couponsService.validateCoupon(code, Number(subtotal) || 0);
  }
}
