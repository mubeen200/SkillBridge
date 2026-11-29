import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateReportDto {
  @ApiProperty({ example: 'clx_reported_user_id' })
  @IsString()
  reportedUserId: string;

  @ApiProperty({ example: 'Inappropriate or disrespectful behavior' })
  @IsString()
  reason: string;

  @ApiPropertyOptional({ example: 'Optional context about what happened.' })
  @IsOptional()
  @IsString()
  details?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  alsoBlock?: boolean;
}
