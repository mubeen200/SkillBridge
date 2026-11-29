import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateReportDto } from './dto/safety.dto';
import { SafetyService } from './safety.service';

@ApiTags('Safety, Report & Block')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('safety')
export class SafetyController {
  constructor(private safetyService: SafetyService) {}

  @Post('report')
  @ApiOperation({ summary: 'Submit a private safety report (with optional block) (Screen 25)' })
  report(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) {
    return this.safetyService.reportUser(user.id, dto);
  }

  @Get('blocks')
  @ApiOperation({ summary: 'List users blocked by current user (Screen 25)' })
  getBlocks(@CurrentUser() user: AuthUser) {
    return this.safetyService.getBlockedUsers(user.id);
  }

  @Post('blocks/:targetUserId')
  @ApiOperation({ summary: 'Block a user' })
  block(@CurrentUser() user: AuthUser, @Param('targetUserId') targetUserId: string) {
    return this.safetyService.blockUser(user.id, targetUserId);
  }

  @Delete('blocks/:targetUserId')
  @ApiOperation({ summary: 'Unblock a user' })
  unblock(@CurrentUser() user: AuthUser, @Param('targetUserId') targetUserId: string) {
    return this.safetyService.unblockUser(user.id, targetUserId);
  }
}
