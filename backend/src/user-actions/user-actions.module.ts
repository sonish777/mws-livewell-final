import { Module } from '@nestjs/common';
import { UserActionsService } from './user-actions.service';
import { UserActionsCompletionService } from './user-actions-completion.service';
import { MongooseModule } from '@nestjs/mongoose';
import { UserAction, UserActionSchema } from './schemas/user-action.schema';
import {
  UserActionCompletionSchema,
  UserActionCompletion,
} from './schemas/user-action-completion.schema';
import {
  UserSuggestedAction,
  UserSuggestedActionSchema,
} from 'src/actions/schemas/user-suggested-action.schema';
import {
  ActionTemplate,
  ActionTemplateSchema,
} from 'src/actions/schemas/action-template.schema';
import { UserActionsController } from './user-actions.controller';
import { UsersModule } from 'src/users/users.module';
import { InteractionLogsModule } from 'src/interaction-logs/interaction-logs.module';
import { AchievementsModule } from 'src/achievements/achievements.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: UserAction.name, schema: UserActionSchema },
      { name: UserSuggestedAction.name, schema: UserSuggestedActionSchema },
      { name: ActionTemplate.name, schema: ActionTemplateSchema },
      { name: UserActionCompletion.name, schema: UserActionCompletionSchema },
    ]),
    UsersModule,
    InteractionLogsModule,
    AchievementsModule,
  ],
  providers: [UserActionsService, UserActionsCompletionService],
  exports: [UserActionsService, UserActionsCompletionService],
  controllers: [UserActionsController],
})
export class UserActionsModule {}
