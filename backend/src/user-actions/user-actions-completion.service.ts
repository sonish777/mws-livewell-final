import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  UserActionCompletion,
  UserActionCompletionDocument,
} from './schemas/user-action-completion.schema';
import { UserActionDocument } from './schemas/user-action.schema';
import { getWeekRange } from 'src/common/utils/date.util';
import { AchievementTrackerService } from 'src/achievements/achievement-tracker.service';

@Injectable()
export class UserActionsCompletionService {
  constructor(
    @InjectModel(UserActionCompletion.name)
    private userActionCompletionModel: Model<UserActionCompletionDocument>,
    private readonly achievementTrackerService: AchievementTrackerService, // ADD THIS
  ) {}

  async completeGoal(
    userId: string,
    actions: UserActionDocument[],
    frequency: string,
  ) {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    // Check if a completion already exists for today
    const existing = await this.userActionCompletionModel.findOne({
      user_id: userId,
      completed_at: { $gte: startOfDay, $lte: endOfDay },
    });

    if (existing) {
      return {
        message: 'Goal already marked as complete for today',
        record: existing,
      };
    }
    const completion = new this.userActionCompletionModel({
      user_id: new Types.ObjectId(userId),
      action_ids: actions.map((a) => a._id),
      completed_at: new Date(),
      frequency,
    });
    await completion.save();
    await this.achievementTrackerService.onDayComplete(userId);
    return {
      message: 'Goal already marked as complete for today',
      record: completion,
    };
  }

  async checkAllGoalsCompletedToday(
    userId: string,
    date: Date,
    actions: UserActionDocument[],
  ) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setHours(23, 59, 59, 999);

    for (const action of actions) {
      if (action.frequency === 'daily') {
        const count = await this.userActionCompletionModel.countDocuments({
          user_id: userId,
          action_id: action._id,
          completed_at: { $gte: startOfDay, $lte: endOfDay },
        });
        if (count === 0) return false;
      } else if (action.frequency === 'weekly') {
        const { start, end } = getWeekRange(date);
        const count = await this.userActionCompletionModel.countDocuments({
          user_id: userId,
          action_id: action._id,
          completed_at: { $gte: start, $lte: end },
        });
        if (count === 0) return false;
      }
    }

    return true;
  }

  async getGoalStreak(userId: string) {
    const completions = await this.userActionCompletionModel
      .find({ user_id: new Types.ObjectId(userId) })
      .sort({ completed_at: -1 })
      .select('completed_at')
      .lean();

    if (!completions.length) return { dailyStreak: 0 };

    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (const completion of completions) {
      const day = new Date(completion.completed_at);
      day.setHours(0, 0, 0, 0);

      const diffDays = Math.round(
        (currentDate.getTime() - day.getTime()) / (1000 * 60 * 60 * 24),
      );

      if (diffDays === 0 || diffDays === 1) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }

    return { dailyStreak: streak };
  }
}
