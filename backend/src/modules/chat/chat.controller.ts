import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ChatService } from './chat.service.js';
import { ChatRequestDto } from './dto/chat-request.dto.js';

@ApiTags('Trợ lý AI & MirageAI Proxy (Chat)')
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({
    summary: 'Gửi tin nhắn tới Chatbot (tự động định tuyến qua MirageAI Proxy, Direct LLM hoặc Supabase Fallback)',
  })
  @ApiResponse({ status: 201, description: 'Phản hồi từ trợ lý AI thành công' })
  @ApiResponse({ status: 400, description: 'Payload tin nhắn không hợp lệ' })
  sendMessage(@Body() body: ChatRequestDto) {
    return this.chatService.chat(body);
  }
}
