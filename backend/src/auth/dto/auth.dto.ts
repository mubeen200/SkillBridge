import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Mubeen Ahmed' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: 'mubeen@skillbridge.app' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SkillBridge123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ example: 'Lahore' })
  @IsOptional()
  @IsString()
  city?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'mubeen@skillbridge.app' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SkillBridge123' })
  @IsString()
  password: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'mubeen@skillbridge.app' })
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'reset-token-here' })
  @IsString()
  token: string;

  @ApiProperty({ example: 'NewPassword123', minLength: 8 })
  @IsString()
  @MinLength(8)
  newPassword: string;
}
