import { createNestApp } from './app.factory.js';

async function bootstrap() {
  const app = await createNestApp();
  const port = process.env.PORT ?? 5000;
  await app.listen(port);
  console.log(`\n🚀 FASHION HUB Backend API is running on: http://localhost:${port}/api`);
  console.log(`📚 Swagger OpenAPI Documentation available at: http://localhost:${port}/api/docs\n`);
}

await bootstrap();
