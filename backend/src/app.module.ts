import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { CouponsModule } from './modules/coupons/coupons.module.js';
import { ChatModule } from './modules/chat/chat.module.js';

@Module({
  imports: [
    DatabaseModule,
    ProductsModule,
    OrdersModule,
    PaymentModule,
    CouponsModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
