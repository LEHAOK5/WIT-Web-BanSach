import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DatabaseService } from './database.service.js';

@ApiTags('Hệ thống (Health)')
@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  @ApiOperation({ summary: 'Kiểm tra trạng thái kết nối API và Supabase PostgreSQL' })
  @ApiResponse({ status: 200, description: 'Kết nối ổn định' })
  async check() {
    const connected = await this.db.ping();
    return {
      status: connected ? 'ok' : 'degraded',
      database: connected ? 'supabase-postgresql-connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    };
  }
}
