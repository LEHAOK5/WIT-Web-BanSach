import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ProductsService } from './products.service.js';
import { FilterProductDto } from './dto/filter-product.dto.js';

@ApiTags('Sản phẩm & Danh mục (Catalog)')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách sản phẩm (có lọc, tìm kiếm và phân trang)' })
  @ApiResponse({ status: 200, description: 'Danh sách sản phẩm thành công' })
  findAll(@Query() filterDto: FilterProductDto) {
    return this.productsService.findAll(filterDto);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Lấy toàn bộ danh mục sản phẩm (Đồ Nam, Đồ Nữ, Phụ kiện, Bộ mặc nhà)' })
  @ApiResponse({ status: 200, description: 'Danh sách danh mục thành công' })
  findCategories() {
    return this.productsService.findAllCategories();
  }

  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Xem chi tiết sản phẩm theo ID hoặc Slug (hỗ trợ trang PDP)' })
  @ApiParam({ name: 'idOrSlug', description: 'Mã ID hoặc slug đường dẫn sản phẩm' })
  @ApiResponse({ status: 200, description: 'Chi tiết sản phẩm' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy sản phẩm' })
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.productsService.findOne(idOrSlug);
  }
}
