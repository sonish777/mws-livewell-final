import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsDateString } from 'class-validator';

export class CreateReminderDto {
  @ApiProperty({ description: 'Reminder title' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Scheduled date and time in ISO format' })
  @IsDateString()
  @IsNotEmpty()
  date_time: string; // will be converted to Date
}
