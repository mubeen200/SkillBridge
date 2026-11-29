import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Mubeen Ahmed' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({ example: 'CS student happy to swap Python for UI design.' })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: 'Lahore' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: ['English', 'Urdu'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @ApiPropertyOptional({ example: ['Python', 'Git & GitHub'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  teachSkills?: string[];

  @ApiPropertyOptional({ example: ['Figma', 'Acoustic Guitar'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  learnSkills?: string[];

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  onboardingCompleted?: boolean;
}

export class UpdateAccessibilityDto {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  highContrast?: boolean;

  @ApiPropertyOptional({ example: 1.2, description: '1.0 (Default), 1.2 (Large), 1.4 (Extra Large)' })
  @IsOptional()
  @IsNumber()
  @Min(1.0)
  @Max(1.6)
  textScale?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  reduceMotion?: boolean;

  @ApiPropertyOptional({ example: 'English' })
  @IsOptional()
  @IsString()
  appLanguage?: string;

  @ApiPropertyOptional({ example: ['Captioned Video', 'Text-Chat Friendly'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  defaultCommPrefs?: string[];
}
