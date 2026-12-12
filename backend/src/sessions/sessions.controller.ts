import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import {
  CreateSessionDto,
  FilterSessionsQueryDto,
  RescheduleSessionDto,
  ScheduleReturnDto,
} from './dto/sessions.dto';
import { SessionsService } from './sessions.service';

@ApiTags('Sessions & Skill Swaps')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sessions')
export class SessionsController {
  constructor(private sessionsService: SessionsService) {}

  @Post()
  @ApiOperation({ summary: 'Request a learning session or propose a 1-on-1 swap (Screens 10 & 11)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateSessionDto) {
    return this.sessionsService.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my sessions filtered by PENDING, ACCEPTED, COMPLETED (Screens 14, 15, 30)' })
  findMine(@CurrentUser() user: AuthUser, @Query() query: FilterSessionsQueryDto) {
    return this.sessionsService.findMine(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific session (Screen 16)' })
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.findOne(id, user.id);
  }

  @Patch(':id/accept')
  @ApiOperation({ summary: 'Accept an incoming session/swap request (Screen 14)' })
  accept(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.accept(id, user.id);
  }

  @Patch(':id/decline')
  @ApiOperation({ summary: 'Decline an incoming session/swap request (Screen 14)' })
  decline(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.decline(id, user.id);
  }

  @Patch(':id/reschedule')
  @ApiOperation({ summary: 'Propose a new date/time for a session (Screen 29)' })
  reschedule(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RescheduleSessionDto,
  ) {
    return this.sessionsService.reschedule(id, user.id, dto);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Mark session complete & update Skill Credits / Badges (Screens 16 & 31)' })
  complete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.complete(id, user.id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a session (Screen 16)' })
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.cancel(id, user.id);
  }

  @Patch(':id/return')
  @ApiOperation({ summary: 'Set when the requester of a swap teaches back (the second half)' })
  scheduleReturn(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: ScheduleReturnDto) {
    return this.sessionsService.scheduleReturn(id, user.id, dto.scheduledAt);
  }

  @Patch(':id/return/complete')
  @ApiOperation({ summary: 'Mark the second half of a swap as done' })
  completeReturn(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.completeReturn(id, user.id);
  }

  @Patch(':id/return/missed')
  @ApiOperation({ summary: "The second half of a swap didn't happen: clear its time so it can be rescheduled" })
  missReturn(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.sessionsService.missReturn(id, user.id);
  }
}
