import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsArray, ValidateNested, IsNumber, Min, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class OrderItemDto {
  @ApiProperty({ example: 'prod-1', description: 'ID sản phẩm' })
  @IsNotEmpty()
  @IsString()
  productId: string;

  @ApiProperty({ example: 'Áo khoác Blazer Classic Nam' })
  @IsNotEmpty()
  @IsString()
  productName: string;

  @ApiProperty({ example: 'Be', description: 'Màu sắc đã chọn' })
  @IsNotEmpty()
  @IsString()
  color: string;

  @ApiProperty({ example: 'L', description: 'Kích cỡ đã chọn' })
  @IsNotEmpty()
  @IsString()
  size: string;

  @ApiProperty({ example: 459000, description: 'Đơn giá tại thời điểm đặt hàng' })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 1, description: 'Số lượng mua' })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/...' })
  @IsOptional()
  @IsString()
  image?: string;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'Nguyễn Văn A', description: 'Họ tên người nhận' })
  @IsNotEmpty()
  @IsString()
  receiverName: string;

  @ApiProperty({ example: '0987654321', description: 'Số điện thoại nhận hàng' })
  @IsNotEmpty()
  @IsString()
  receiverPhone: string;

  @ApiProperty({ example: 'Số 123 Đường Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội' })
  @IsNotEmpty()
  @IsString()
  shippingAddress: string;

  @ApiPropertyOptional({ example: 'VIETQR', enum: ['VIETQR', 'COD', 'VNPAY'], default: 'VIETQR' })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({ example: 'FASHIONHUB', description: 'Mã giảm giá áp dụng' })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiProperty({ type: [OrderItemDto], description: 'Danh sách các mặt hàng' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

export class UpdateOrderStatusDto {
  @ApiProperty({
    example: 'CONFIRMED',
    enum: ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED'],
    description: 'Trạng thái mới của đơn hàng',
  })
  @IsNotEmpty()
  @IsString()
  status: string;
}
