import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/create-order.dto.js';

@ApiTags('Đơn hàng & Quản lý thanh toán (Orders)')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo đơn hàng mới (Checkout & Sinh mã VietQR)' })
  @ApiResponse({ status: 201, description: 'Tạo đơn hàng thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu không hợp lệ' })
  create(@Body() createOrderDto: CreateOrderDto) {
    return this.ordersService.create(createOrderDto);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách toàn bộ đơn hàng (dành cho Admin / Quản trị viên)' })
  @ApiResponse({ status: 200, description: 'Danh sách đơn hàng thành công' })
  findAll() {
    return this.ordersService.findAll();
  }

  @Get(':code')
  @ApiOperation({ summary: 'Tra cứu thông tin đơn hàng theo mã đơn (vd: FH-20261120-891)' })
  @ApiParam({ name: 'code', description: 'Mã đơn hàng hiển thị' })
  @ApiResponse({ status: 200, description: 'Chi tiết đơn hàng' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy đơn hàng' })
  findByCode(@Param('code') code: string) {
    return this.ordersService.findByCode(code);
  }

  @Patch(':code/status')
  @ApiOperation({ summary: 'Cập nhật trạng thái đơn hàng (Duyệt đơn, Đóng gói, Đang giao, Hoàn tất)' })
  @ApiParam({ name: 'code', description: 'Mã đơn hàng' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  updateStatus(@Param('code') code: string, @Body() updateDto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(code, updateDto);
  }
}
