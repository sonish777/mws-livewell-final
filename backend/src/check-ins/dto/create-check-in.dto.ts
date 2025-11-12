import {
  IsOptional,
  IsString,
  IsBoolean,
  IsNumber,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum MoodEnum {
  HAPPY = 'happy',
  NEUTRAL = 'neutral',
  SAD = 'sad',
}

export class CreateCheckinDto {
  @ApiPropertyOptional({ enum: MoodEnum, description: 'Mood of the day' })
  @IsOptional()
  @IsEnum(MoodEnum)
  mood?: MoodEnum;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Did you drink 6–8 glasses today?',
  })
  @IsOptional()
  @IsBoolean()
  hydration?: boolean;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Did you walk or stretch today?',
  })
  @IsOptional()
  @IsBoolean()
  activity?: boolean;

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    maximum: 5,
    description: 'Sleep quality (1–5 stars)',
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  sleep_quality?: number;

  @ApiPropertyOptional({
    type: String,
    description: 'Optional action template ID (trace source)',
  })
  @IsOptional()
  @IsString()
  source_action?: string;
}
