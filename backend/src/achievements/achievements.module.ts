import { Module } from '@nestjs/common';
import { AchievementsService } from './achievements.service';
import { AchievementsController } from './achievements.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Achievement, AchievementSchema } from './schemas/achievement.schema';
import {
  UserAchievement,
  UserAchievementSchema,
} from './schemas/user-achievement.schema';
import { AchievementTrackerService } from './achievement-tracker.service';
import { BullModule } from '@nestjs/bull';
import { UsersModule } from 'src/users/users.module';
import {
  UserActionCompletion,
  UserActionCompletionSchema,
} from 'src/user-actions/schemas/user-action-completion.schema';
import {
  UserAction,
  UserActionSchema,
} from 'src/user-actions/schemas/user-action.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Achievement.name, schema: AchievementSchema },
      { name: UserAchievement.name, schema: UserAchievementSchema },
      { name: UserActionCompletion.name, schema: UserActionCompletionSchema },
      { name: UserAction.name, schema: UserActionSchema },
    ]),
    BullModule.registerQueue({
      name: 'notifications',
    }),
    UsersModule,
  ],
  providers: [AchievementsService, AchievementTrackerService],
  controllers: [AchievementsController],
  exports: [AchievementsService, AchievementTrackerService],
})
export class AchievementsModule {}
