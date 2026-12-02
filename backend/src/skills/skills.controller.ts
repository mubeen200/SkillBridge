import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import {
  CreateSkillListingDto,
  FilterSkillsQueryDto,
  UpdateSkillListingDto,
} from './dto/skills.dto';
import { SkillsService } from './skills.service';

@ApiTags('Skills & Bookmarks')
@Controller('skills')
export class SkillsController {
  constructor(private skillsService: SkillsService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Explore & filter skill listings by mode, language, level, accessibility (Screens 3, 4, 8, 28)' })
  findAll(@Query() query: FilterSkillsQueryDto, @CurrentUser() user?: AuthUser | null) {
    return this.skillsService.findAll(query, user?.id);
  }

  @Get('bookmarks/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user saved/bookmarked skills (Screen 21)' })
  getMyBookmarks(@CurrentUser() user: AuthUser) {
    return this.skillsService.getMyBookmarks(user.id);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get full details of a skill listing with mentor & reviews (Screen 5)' })
  findOne(@Param('id') id: string, @CurrentUser() user?: AuthUser | null) {
    return this.skillsService.findOne(id, user?.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish a new skill listing (Screens 12 & 13)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateSkillListingDto) {
    return this.skillsService.create(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edit or pause/resume an existing skill listing (Screen 23)' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateSkillListingDto,
  ) {
    return this.skillsService.update(id, user.id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a skill listing' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.skillsService.remove(id, user.id);
  }

  @Post(':id/bookmark')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle bookmark on a skill listing (Screens 5 & 21)' })
  toggleBookmark(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.skillsService.toggleBookmark(user.id, id);
  }
}
