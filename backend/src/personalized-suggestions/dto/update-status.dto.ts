import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class UpdateSuggestionStatusDto {
  @ApiProperty({ enum: ['accepted', 'rejected', 'snoozed'] })
  @IsIn(['accepted', 'rejected', 'snoozed'])
  status: string;
}
