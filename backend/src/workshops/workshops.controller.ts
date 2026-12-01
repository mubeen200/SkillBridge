import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateWorkshopDto, UpdateWorkshopDto } from './dto/workshops.dto';
import { WorkshopsService } from './workshops.service';

@ApiTags('Community Circles (Group Workshops)')
@Controller('workshops')
export class WorkshopsController {
  constructor(
    private workshopsService: WorkshopsService,
    private jwtService: JwtService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List upcoming small-group Community Circles with live seat counts' })
  findAll(@Req() req: any) {
    let userId: string | undefined;
    const authHeader: string | undefined = req.headers?.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const decoded = this.jwtService.verify(authHeader.slice(7));
        userId = decoded?.sub;
      } catch {
        // Public list still works even if token is absent/expired
      }
    }
    return this.workshopsService.findAll(userId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Host a new small-group Community Circle' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWorkshopDto) {
    return this.workshopsService.create(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit a Community Circle you host' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateWorkshopDto,
  ) {
    return this.workshopsService.update(id, user.id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a Community Circle you host' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.workshopsService.remove(id, user.id);
  }

  @Post(':id/rsvp')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '1-tap RSVP toggle to join or leave a Community Circle' })
  toggleRsvp(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.workshopsService.toggleRsvp(id, user.id);
  }
}
