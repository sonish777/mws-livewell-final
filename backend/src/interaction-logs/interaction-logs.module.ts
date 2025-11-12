import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { InteractionLogsService } from './interaction-logs.service';
import { MongooseModule } from '@nestjs/mongoose';
import { InteractionLog, InteractionLogSchema } from './interaction-log.schema';
import { UsersModule } from 'src/users/users.module';
import { UserActionsModule } from 'src/user-actions/user-actions.module';
import {
  UserAction,
  UserActionSchema,
} from 'src/user-actions/schemas/user-action.schema';
import { User, UserSchema } from 'src/users/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InteractionLog.name, schema: InteractionLogSchema },
      { name: UserAction.name, schema: UserActionSchema },
      { name: User.name, schema: UserSchema },
    ]),
    BullModule.registerQueue({
      name: 'interaction-logs',
    }),
    UsersModule,
  ],
  providers: [InteractionLogsService],
  exports: [InteractionLogsService],
})
export class InteractionLogsModule { }
