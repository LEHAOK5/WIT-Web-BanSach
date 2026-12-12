import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ChatService } from './chat.service.js';
import { ChatRequestDto } from './dto/chat-request.dto.js';

@ApiTags('Trợ lý AI & MirageAI Proxy (Chat)')
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({
    summary: 'Gửi tin nhắn tới Chatbot (tự động định tuyến qua WIT_GATE Proxy, Direct LLM hoặc Supabase Fallback)',
  })
  @ApiResponse({ status: 201, description: 'Phản hồi từ trợ lý AI thành công' })
  @ApiResponse({ status: 400, description: 'Payload tin nhắn không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Thiết bị bị khóa bởi WIT_GATE (DEVICE_BANNED)' })
  sendMessage(
    @Body() body: ChatRequestDto,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.chatService.chat(body, deviceId);
  }

  @Get('actions/:actionId/status')
  @ApiOperation({
    summary: 'Kiểm tra trạng thái phê duyệt thao tác AI Agent (Human-in-the-Loop Polling)',
  })
  @ApiResponse({ status: 200, description: 'Trạng thái hành động (PENDING, APPROVED, REJECTED)' })
  getActionStatus(@Param('actionId') actionId: string) {
    return this.chatService.getActionStatus(actionId);
  }
}
