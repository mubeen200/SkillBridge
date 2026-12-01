import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { SessionMode } from '@prisma/client';
import { IsArray, IsDateString, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateWorkshopDto {
  @ApiProperty({ example: 'Sunday Figma Auto-Layout Crit' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Design' })
  @IsString()
  category: string;

  @ApiProperty({ example: 'Bring 1 mobile screen and get friendly peer feedback together.' })
  @IsString()
  description: string;

  @ApiProperty({ example: '2026-12-06T16:00:00.000Z' })
  @IsDateString()
  scheduledAt: string;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @IsInt()
  @Min(20)
  @Max(120)
  durationMins?: number;

  @ApiPropertyOptional({ enum: SessionMode, default: SessionMode.ONLINE })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional({ example: 6 })
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(20)
  maxSeats?: number;

  @ApiPropertyOptional({ example: ['English', 'Urdu'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @ApiPropertyOptional({ example: ['Captioned Video', 'Text-Chat Friendly'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accessibilityTags?: string[];
}

export class UpdateWorkshopDto extends PartialType(CreateWorkshopDto) {}
