import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PersonalizedSuggestionsService } from './personalized-suggestions.service';
import { PersonalizedSuggestionsController } from './personalized-suggestions.controller';
import {
  PersonalizedSuggestion,
  PersonalizedSuggestionSchema,
} from './schemas/personalized-suggestion.schema';
import { UserActionsModule } from 'src/user-actions/user-actions.module';
import { PersonalizedSuggestionsCronService } from './personalized-suggestions-cron.service';
import { UsersModule } from 'src/users/users.module';
import { ActionsModule } from 'src/actions/actions.module';
import { BullModule } from '@nestjs/bull';
import { AchievementsModule } from 'src/achievements/achievements.module';
import { InteractionLogsModule } from 'src/interaction-logs/interaction-logs.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: PersonalizedSuggestion.name,
        schema: PersonalizedSuggestionSchema,
      },
    ]),
    BullModule.registerQueue({
      name: 'notifications',
    }),
    UserActionsModule,
    UsersModule,
    ActionsModule,
    AchievementsModule,
    InteractionLogsModule
  ],
  providers: [
    PersonalizedSuggestionsService,
    PersonalizedSuggestionsCronService,
  ],
  controllers: [PersonalizedSuggestionsController],
  exports: [PersonalizedSuggestionsService],
})
export class PersonalizedSuggestionsModule { }
