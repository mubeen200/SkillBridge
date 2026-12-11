import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SessionMode, SessionStatus } from '@prisma/client';
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateSessionDto {
  @ApiProperty({ example: 'clx123skillid' })
  @IsString()
  skillListingId: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isSwap?: boolean;

  @ApiPropertyOptional({ example: 'Python Programming Basics' })
  @IsOptional()
  @IsString()
  offeredSwapTitle?: string;

  @ApiProperty({ example: '2026-12-05T17:30:00.000Z' })
  @IsDateString()
  scheduledAt: string;

  @ApiPropertyOptional({ example: '2026-12-09T17:30:00.000Z', description: 'Swaps only: when the requester teaches back' })
  @IsOptional()
  @IsDateString()
  returnScheduledAt?: string;

  @ApiPropertyOptional({ enum: SessionMode, default: SessionMode.ONLINE })
  @IsOptional()
  @IsEnum(SessionMode)
  mode?: SessionMode;

  @ApiPropertyOptional({ example: 'Prefer captions on + written summary links in chat.' })
  @IsOptional()
  @IsString()
  note?: string;
}

export class RescheduleSessionDto {
  @ApiProperty({ example: '2026-12-06T18:00:00.000Z' })
  @IsDateString()
  scheduledAt: string;

  @ApiPropertyOptional({ example: 'Running 30 mins late from lab.' })
  @IsOptional()
  @IsString()
  rescheduleNote?: string;
}

export class FilterSessionsQueryDto {
  @ApiPropertyOptional({ enum: SessionStatus })
  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;
}

export class ScheduleReturnDto {
  @ApiProperty({ example: '2026-12-09T17:30:00.000Z' })
  @IsDateString()
  scheduledAt: string;
}
