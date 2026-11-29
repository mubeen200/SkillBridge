import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RequestStatus, SessionMode } from '@prisma/client';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateCommunityRequestDto {
  @ApiProperty({ example: 'Basic Pakistan Sign Language (PSL)' })
  @IsString()
  wantedSkill: string;

  @ApiPropertyOptional({ example: 'Languages' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'Python Programming Basics' })
  @IsOptional()
  @IsString()
  offeredSwapSkill?: string;

  @ApiPropertyOptional({ enum: SessionMode, default: SessionMode.ONLINE })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional({ example: ['Urdu', 'English'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];

  @ApiPropertyOptional({ example: ['Captioned Video', 'Text-Chat Friendly'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  accessibilityNeeds?: string[];

  @ApiPropertyOptional({ example: 'Looking for friendly evening sessions.' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateCommunityRequestStatusDto {
  @ApiProperty({ enum: RequestStatus })
  @IsEnum(RequestStatus)
  status: RequestStatus;
}
