import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';

export class ParamIdDto {
  @IsMongoId()
  @ApiProperty({
    description: 'The MongoDB ObjectId of the resource',
    type: String,
    example: '64f0c3e5a1b2c3d4e5f67890',
  })
  id: string;
}
