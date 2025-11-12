import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class SendNotificationDto {
  @ApiProperty({ description: 'The FCM device token' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ description: 'Notification title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Notification body message' })
  @IsString()
  @IsNotEmpty()
  message: string;
}
