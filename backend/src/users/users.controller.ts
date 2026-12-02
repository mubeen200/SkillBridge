import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateAccessibilityDto, UpdateProfileDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Users & Accessibility')
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get logged-in user profile, skills & stats (Screen 22)' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.usersService.getMyProfile(user.id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update onboarding skills, languages, or profile bio (Screens 2, 7, 23)' })
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Patch('me/accessibility')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update High-Contrast, Text Size, Reduce Motion & Comm Prefs (Screen 24)' })
  updateAccessibility(@CurrentUser() user: AuthUser, @Body() dto: UpdateAccessibilityDto) {
    return this.usersService.updateAccessibility(user.id, dto);
  }

  @Get('me/credits')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Skill Credits balance, badges & credit history (Screen 31)' })
  getCredits(@CurrentUser() user: AuthUser) {
    return this.usersService.getCreditsAndBadges(user.id);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get a public mentor profile with offered skills & reviews (Screen 9)' })
  getPublicProfile(@Param('id') id: string, @CurrentUser() viewer?: AuthUser | null) {
    return this.usersService.getPublicProfile(id, viewer?.id);
  }
}
