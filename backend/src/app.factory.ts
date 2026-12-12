import 'reflect-metadata';
import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

export async function createNestApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule);

  const extraOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (
        !origin ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
        extraOrigins.includes(origin)
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('FASHION HUB - E-Commerce RESTful API')
    .setDescription(
      'Hệ thống Backend API cho Cửa hàng trực tuyến Fashion Hub. Hỗ trợ đầy đủ Catalog, Giỏ hàng, Đơn hàng, Webhook VietQR SePAY/Casso, Khuyến mãi và Trợ lý AI.',
    )
    .setVersion('1.0')
    .addTag('Sản phẩm & Danh mục (Catalog)', 'Quản lý danh mục, tìm kiếm và chi tiết sản phẩm PDP')
    .addTag('Đơn hàng & Quản lý thanh toán (Orders)', 'Quy trình đặt hàng, quản lý đơn và cập nhật trạng thái')
    .addTag('Cổng thanh toán & Webhook (VietQR)', 'Tạo mã QR động và xử lý Webhook đối soát tiền tự động')
    .addTag('Mã giảm giá & Khuyến mãi (Coupons)', 'Xác thực mã giảm giá và tính toán chiết khấu')
    .addTag('Trợ lý AI & MirageAI Proxy (Chat)', 'Tư vấn sản phẩm và kết nối cổng bảo vệ MirageAI')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(
    'api/docs',
    app,
    document,
    process.env.VERCEL
      ? {
          customSiteTitle: 'FASHION HUB API Docs',
          customCssUrl: 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui.min.css',
          customJs: [
            'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui-bundle.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui-standalone-preset.min.js',
          ],
        }
      : {
          customSiteTitle: 'FASHION HUB API Docs',
        },
  );

  await app.init();
  return app;
}
