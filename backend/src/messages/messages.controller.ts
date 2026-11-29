import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { SendMessageDto } from './dto/messages.dto';
import { MessagesService } from './messages.service';

@ApiTags('Messages (In-App Chat)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Get('inbox')
  @ApiOperation({ summary: 'Get conversation inbox with unread counts (Screen 18)' })
  getInbox(@CurrentUser() user: AuthUser) {
    return this.messagesService.getInbox(user.id);
  }

  @Get('thread/:otherUserId')
  @ApiOperation({ summary: 'Get 1-on-1 chat history & mark messages as read (Screen 19)' })
  getThread(@CurrentUser() user: AuthUser, @Param('otherUserId') otherUserId: string) {
    return this.messagesService.getThread(user.id, otherUserId);
  }

  @Post()
  @ApiOperation({ summary: 'Send a text message to a mentor or learner (Screen 19)' })
  send(@CurrentUser() user: AuthUser, @Body() dto: SendMessageDto) {
    return this.messagesService.sendMessage(user.id, dto);
  }
}
