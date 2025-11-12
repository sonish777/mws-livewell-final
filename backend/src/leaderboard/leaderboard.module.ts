import { Module } from '@nestjs/common';
import { LeaderboardController } from './leaderboard.controller';
import { LeaderboardService } from './leaderboard.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Checkin, CheckinSchema } from 'src/check-ins/schemas/check-in.schema';
import {
  UserActionCompletion,
  UserActionCompletionSchema,
} from 'src/user-actions/schemas/user-action-completion.schema';
import { User, UserSchema } from 'src/users/user.schema';
import { UsersModule } from 'src/users/users.module';
import { UserAchievement, UserAchievementSchema } from 'src/achievements/schemas/user-achievement.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Checkin.name, schema: CheckinSchema }]),
    MongooseModule.forFeature([
      { name: UserActionCompletion.name, schema: UserActionCompletionSchema },
    ]),
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    MongooseModule.forFeature([{ name: UserAchievement.name, schema: UserAchievementSchema }]),
    UsersModule,
  ],
  controllers: [LeaderboardController],
  providers: [LeaderboardService],
})
export class LeaderboardModule { }
