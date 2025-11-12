import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional, IsString } from 'class-validator';

export class UpdateDietaryPreferencesDto {
  @ApiProperty({
    description: 'List of dietary preferences',
    example: ['vegetarian', 'gluten-free'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dietaryPreferences?: string[];

  @ApiProperty({
    description: 'List of allergies (comma separated or array)',
    example: 'nuts,dairy',
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.split(',').map((v) => v.trim()) : value,
  )
  @IsArray()
  @IsString({ each: true })
  allergies?: string[];
}
