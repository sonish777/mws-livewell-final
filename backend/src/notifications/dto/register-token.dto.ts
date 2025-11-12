// src/notifications/dto/register-token.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RegisterTokenDto {
  @ApiProperty({ description: 'The FCM device token' })
  @IsString()
  @IsNotEmpty()
  token: string;
}
