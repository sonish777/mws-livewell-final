import { IsEnum, IsOptional } from 'class-validator';
import { AvoidCategory } from '../../common/enums/avoid-category.enum';
import { ApiProperty } from '@nestjs/swagger';

export class FindResourcesQueryDto {
  @ApiProperty({
    description: 'Filter resources by a specific AVOID category',
    enum: AvoidCategory,
    required: false,
  })
  @IsOptional()
  @IsEnum(AvoidCategory)
  category?: AvoidCategory;
}
