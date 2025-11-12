import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Chat, ChatSchema } from './schemas/chat.schema';
import { UsersModule } from 'src/users/users.module';
import { ActionsModule } from 'src/actions/actions.module';
import { UserActionsModule } from 'src/user-actions/user-actions.module';
import { RemindersModule } from 'src/reminders/reminders.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Chat.name, schema: ChatSchema }]),
    UsersModule,
    ActionsModule,
    UserActionsModule,
    RemindersModule,
  ],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
