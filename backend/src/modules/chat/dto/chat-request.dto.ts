import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class ChatMessageDto {
  @ApiProperty({ example: 'user', enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @ApiProperty({ example: 'Tư vấn giúp mình áo khoác blazer nam đi làm' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  content: string;
}

export class ChatRequestDto {
  @ApiProperty({
    example: 'fh-sess-9a8b7c6d',
    description: 'Mã phiên chat duy nhất dùng cho Sticky Session của MirageAI',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  sessionId: string;

  @ApiProperty({ type: [ChatMessageDto], description: 'Lịch sử hội thoại gần nhất' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages: ChatMessageDto[];

  @ApiPropertyOptional({
    example: true,
    description: 'Bật hoặc tắt lớp bảo vệ WIT_GATE Proxy (mặc định true)',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  protectionEnabled?: boolean;
}
