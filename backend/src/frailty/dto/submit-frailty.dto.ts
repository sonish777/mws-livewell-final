import {
  IsArray,
  ArrayNotEmpty,
  ValidateNested,
  IsString,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class FieldResponseDto {
  @ApiProperty({
    description: 'The ID of the field being responded to',
    example: '507f1f77bcf86cd799439011',
  })
  @IsString()
  @IsNotEmpty()
  fieldId: string;

  @ApiProperty({
    description: 'The label/name of the field',
    example: 'Age',
  })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({
    description: 'The response value for this field',
    example: '75',
  })
  @IsString()
  @IsNotEmpty()
  value: string;
}

export class SubmitFrailtyDto {
  @ApiProperty({
    description: 'Array of field responses for the frailty assessment',
    type: [FieldResponseDto],
    example: [
      {
        fieldId: '507f1f77bcf86cd799439011',
        label: 'Age',
        value: '75',
      },
      {
        fieldId: '507f1f77bcf86cd799439012',
        label: 'Weight Loss',
        value: 'Yes',
      },
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => FieldResponseDto)
  responses: FieldResponseDto[];
}
