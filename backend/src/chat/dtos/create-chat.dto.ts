import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateChatDto {
  @ApiProperty({ description: 'Message sent by the user' })
  @IsString()
  @IsNotEmpty()
  userMessage: string;
}
