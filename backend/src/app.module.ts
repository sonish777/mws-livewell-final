import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { DatabaseProvider } from './database/database.provider';
import { FrailtyModule } from './frailty/frailty.module';
import { ActionsModule } from './actions/actions.module';
import { UserActionsModule } from './user-actions/user-actions.module';
import { InteractionLogsModule } from './interaction-logs/interaction-logs.module';
import { BullModule } from '@nestjs/bull';
import { NotificationsModule } from './notifications/notifications.module';
import { RemindersModule } from './reminders/reminders.module';
import { ScheduleModule } from '@nestjs/schedule';
import { ScraperModule } from './scraper/scraper.module';
import { ResourcesModule } from './resources/resources.module';
import { CheckInsModule } from './check-ins/check-ins.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { ChatModule } from './chat/chat.module';
import { EventsModule } from './events/events.module';
import { PersonalizedSuggestionsModule } from './personalized-suggestions/personalized-suggestions.module';
import { UserEventsModule } from './user-events/user-events.module';
import { AchievementsModule } from './achievements/achievements.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { VaccinationsModule } from './vaccinations/vaccinations.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    AuthModule,
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: Number(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD,
      },
    }),
    UsersModule,
    DatabaseProvider,
    FrailtyModule,
    ActionsModule,
    UserActionsModule,
    InteractionLogsModule,
    NotificationsModule,
    RemindersModule,
    ScraperModule,
    ResourcesModule,
    CheckInsModule,
    LeaderboardModule,
    ChatModule,
    EventsModule,
    PersonalizedSuggestionsModule,
    UserEventsModule,
    AchievementsModule,
    OnboardingModule,
    VaccinationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
