import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dtos/create-chat.dto';
import { AuthGuard } from 'src/auth/auth-guard';
import { ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { GetChatsQueryDto } from './dtos/get-chats-query.dto';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('chat')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async createChat(@Body() dto: CreateChatDto, @Req() req) {
    return this.chatService.createChat(req.user, dto);
  }

  @Get()
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  async getChatsPaginated(@Query() query: GetChatsQueryDto, @Req() req) {
    const { page, limit } = query;
    return this.chatService.getChatsPaginated(req.user.id, page, limit);
  }
}
