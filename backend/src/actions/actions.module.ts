import { Module } from '@nestjs/common';
import { ActionsController } from './actions.controller';
import { ActionsService } from './actions.service';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ActionTemplate,
  ActionTemplateSchema,
} from './schemas/action-template.schema';
import {
  UserSuggestedAction,
  UserSuggestedActionSchema,
} from './schemas/user-suggested-action.schema';
import { UsersModule } from 'src/users/users.module';
import { UserActionsModule } from 'src/user-actions/user-actions.module';
import { FrailtyModule } from 'src/frailty/frailty.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ActionTemplate.name, schema: ActionTemplateSchema },
      { name: UserSuggestedAction.name, schema: UserSuggestedActionSchema },
    ]),
    UsersModule,
    UserActionsModule,
    FrailtyModule,
  ],
  controllers: [ActionsController],
  providers: [ActionsService],
  exports: [ActionsService],
})
export class ActionsModule {}
