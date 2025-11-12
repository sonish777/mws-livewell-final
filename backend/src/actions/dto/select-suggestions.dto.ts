// src/actions/dto/select-suggestions.dto.ts
import { IsArray, ArrayNotEmpty, IsMongoId, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SelectSuggestionsDto {
  @ApiProperty({
    description: 'Array of suggested action IDs selected by the user',
    type: [String],
    example: ['64f8a1b2c3d4e5f678901234', '64f8a1b2c3d4e5f678901235'],
  })
  @IsArray()
  @ArrayMinSize(2, { message: 'You must select at least 2 goals' })
  // @ArrayNotEmpty()
  @IsMongoId({ each: true }) // validates that each item is a valid MongoDB ObjectId
  suggestedActionIds: string[];
}
