// src/user-actions/dto/update-progress.dto.ts
import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateProgressDto {
  @ApiProperty({ description: 'Increment amount for the action progress' })
  @IsInt()
  @Min(1)
  progress: number;
}
