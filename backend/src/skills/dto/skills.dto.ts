import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SessionMode, SkillLevel } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateSkillListingDto {
  @ApiProperty({ example: 'Beginner Python for Everyday Automation' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Coding' })
  @IsString()
  category: string;

  @ApiPropertyOptional({ enum: SkillLevel, default: SkillLevel.BEGINNER })
  @IsOptional()
  @IsEnum(SkillLevel)
  level?: SkillLevel;

  @ApiProperty({ example: 'Learn Python basics and write a real file-automation script.' })
  @IsString()
  description: string;

  @ApiPropertyOptional({ enum: SessionMode, default: SessionMode.ONLINE })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(180)
  durationMins?: number;

  @ApiPropertyOptional({ example: ['English', 'Urdu'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @ApiPropertyOptional({ example: ['Text-Chat Friendly', 'Captioned Video'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accessibilityTags?: string[];

  @ApiPropertyOptional({ example: ['Write and run your first Python script'], description: 'Up to 3 concrete learner outcomes' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  outcomes?: string[];

  @ApiPropertyOptional({ example: ['Mon', 'Wed', 'Fri'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  availabilityDays?: string[];

  @ApiPropertyOptional({ example: 'Evening' })
  @IsOptional()
  availabilityTime?: string | string[];
}

export class UpdateSkillListingDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ enum: SkillLevel })
  @IsOptional()
  @IsEnum(SkillLevel)
  level?: SkillLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: SessionMode })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(180)
  durationMins?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accessibilityTags?: string[];

  @ApiPropertyOptional({ example: ['Write and run your first Python script'], description: 'Up to 3 concrete learner outcomes' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  outcomes?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  availabilityDays?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  availabilityTime?: string | string[];

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class FilterSkillsQueryDto {
  @ApiPropertyOptional({ description: 'Search keyword in title, description, or mentor name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'Design' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ enum: SessionMode })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional({ enum: SkillLevel })
  @IsOptional()
  @IsEnum(SkillLevel)
  level?: SkillLevel;

  @ApiPropertyOptional({ example: 'Urdu' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ example: 'Captioned Video' })
  @IsOptional()
  @IsString()
  accessibilityTag?: string;
}
