import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import {
  CreateCommunityRequestDto,
  UpdateCommunityRequestStatusDto,
} from './dto/requests.dto';
import { RequestsService } from './requests.service';

@ApiTags('Community Requests')
@Controller('requests')
export class RequestsController {
  constructor(private requestsService: RequestsService) {}

  @Get()
  @ApiOperation({ summary: 'List open community skill requests (Screen 27)' })
  findAll() {
    return this.requestsService.findAllOpen();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Post a new skill request to the community (Screen 27)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCommunityRequestDto) {
    return this.requestsService.create(user.id, dto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update status of your community request (OPEN/MATCHED/CLOSED)' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateCommunityRequestStatusDto,
  ) {
    return this.requestsService.updateStatus(id, user.id, dto);
  }
}
