import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { DatabaseService } from './../src/database/database.service.js';

describe('Fishsion Backend + Supabase PostgreSQL (e2e)', () => {
  let app: INestApplication<App>;
  let db: DatabaseService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: false,
      }),
    );
    await app.init();
    db = moduleFixture.get<DatabaseService>(DatabaseService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET) verifies live Supabase PostgreSQL connection', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('supabase-postgresql-connected');
  });

  it('/products & /products/categories (GET) return seeded Supabase catalog', async () => {
    const catRes = await request(app.getHttpServer()).get('/products/categories').expect(200);
    expect(catRes.body).toHaveLength(4);

    const prodRes = await request(app.getHttpServer()).get('/products').expect(200);
    expect(prodRes.body.total).toBeGreaterThanOrEqual(8);
    expect(prodRes.body.data[0]).toHaveProperty('basePrice');
    expect(typeof prodRes.body.data[0].basePrice).toBe('number');

    const detailRes = await request(app.getHttpServer()).get('/products/prod-1').expect(200);
    expect(detailRes.body.slug).toBe('ao-khoac-blazer-classic-nam');
    expect(detailRes.body.variants.length).toBeGreaterThanOrEqual(4);
  });

  it('/coupons/validate (GET) validates seeded coupon from Supabase', async () => {
    const res = await request(app.getHttpServer())
      .get('/coupons/validate?code=FASHIONHUB&subtotal=500000')
      .expect(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.discountAmount).toBe(50000);
  });

  it('/orders (POST -> GET -> cleanup) persists order and items in Supabase transaction', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/orders')
      .send({
        receiverName: 'Test E2E Buyer',
        receiverPhone: '0901234567',
        shippingAddress: '123 Test Street, TP.HCM',
        paymentMethod: 'VIETQR',
        items: [
          {
            productId: 'prod-1',
            productName: 'Áo khoác Blazer Classic Nam',
            color: 'Be',
            size: 'L',
            price: 459000,
            quantity: 1,
          },
        ],
      })
      .expect(201);

    const createdId = createRes.body.id as string;
    const orderCode = createRes.body.orderCode as string;
    expect(orderCode).toMatch(/^FH-/);
    expect(createRes.body.finalAmount).toBe(489000);

    try {
      const lookupRes = await request(app.getHttpServer()).get(`/orders/${orderCode}`).expect(200);
      expect(lookupRes.body.items).toHaveLength(1);
    } finally {
      await db.query('DELETE FROM orders WHERE id = $1', [createdId]);
    }
  });

  it('/chat (POST) answers catalog and order lookup questions from Supabase in fallback mode', async () => {
    const prevProvider = process.env.CHAT_PROVIDER;
    const prevMirageUrl = process.env.MIRAGE_BASE_URL;
    const prevMirageKey = process.env.MIRAGE_API_KEY;
    const prevDirectUrl = process.env.DIRECT_AI_BASE_URL;
    const prevDirectKey = process.env.DIRECT_AI_API_KEY;
    delete process.env.CHAT_PROVIDER;
    delete process.env.MIRAGE_BASE_URL;
    delete process.env.MIRAGE_API_KEY;
    delete process.env.DIRECT_AI_BASE_URL;
    delete process.env.DIRECT_AI_API_KEY;

    try {
      const res = await request(app.getHttpServer())
        .post('/chat')
        .send({
          sessionId: 'fh-sess-e2e',
          messages: [{ role: 'user', content: 'Kiểm tra giúp tôi đơn hàng FH-20261120-891' }],
        })
        .expect(201);

      expect(res.body.sessionId).toBe('fh-sess-e2e');
      expect(res.body.mode).toBe('supabase-fallback');
      expect(res.body.reply).toContain('FH-20261120-891');
      expect(res.body.reply).toContain('CONFIRMED');
    } finally {
      if (prevProvider !== undefined) process.env.CHAT_PROVIDER = prevProvider;
      if (prevMirageUrl !== undefined) process.env.MIRAGE_BASE_URL = prevMirageUrl;
      if (prevMirageKey !== undefined) process.env.MIRAGE_API_KEY = prevMirageKey;
      if (prevDirectUrl !== undefined) process.env.DIRECT_AI_BASE_URL = prevDirectUrl;
      if (prevDirectKey !== undefined) process.env.DIRECT_AI_API_KEY = prevDirectKey;
    }
  });
});
