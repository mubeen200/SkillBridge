import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ example: 'clx_other_user_id' })
  @IsString()
  receiverId: string;

  @ApiPropertyOptional({ example: 'clx_session_id' })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiProperty({ example: 'Hi! Looking forward to our Figma swap with live captions.' })
  @IsString()
  @MinLength(1)
  body: string;
}
