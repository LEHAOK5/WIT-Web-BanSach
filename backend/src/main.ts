import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Enable CORS for Frontend (Next.js at port 3000)
  app.enableCors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // 2. Set Global Prefix
  app.setGlobalPrefix('api');

  // 3. Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // 4. Setup Swagger / OpenAPI Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('FASHION HUB - E-Commerce RESTful API')
    .setDescription(
      'Hệ thống Backend API cho Cửa hàng trực tuyến Fashion Hub theo chuẩn báo cáo đề án. Hỗ trợ đầy đủ Catalog, Giỏ hàng, Đơn hàng, Webhook VietQR SePAY/Casso và Khuyến mãi.',
    )
    .setVersion('1.0')
    .addTag('Sản phẩm & Danh mục (Catalog)', 'Quản lý danh mục, tìm kiếm và chi tiết sản phẩm PDP')
    .addTag('Đơn hàng & Quản lý thanh toán (Orders)', 'Quy trình đặt hàng, quản lý đơn và cập nhật trạng thái')
    .addTag('Cổng thanh toán & Webhook (VietQR)', 'Tạo mã QR động và xử lý Webhook đối soát tiền tự động')
    .addTag('Mã giảm giá & Khuyến mãi (Coupons)', 'Xác thực mã giảm giá và tính toán chiết khấu')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'FASHION HUB API Docs',
  });

  const port = process.env.PORT ?? 5000;
  await app.listen(port);
  console.log(`\n🚀 FASHION HUB Backend API is running on: http://localhost:${port}/api`);
  console.log(`📚 Swagger OpenAPI Documentation available at: http://localhost:${port}/api/docs\n`);
}

await bootstrap();
