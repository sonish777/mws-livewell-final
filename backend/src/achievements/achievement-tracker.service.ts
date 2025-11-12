// src/achievements/achievement-tracker.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { AchievementsService } from './achievements.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  UserActionCompletion,
  UserActionCompletionDocument,
} from 'src/user-actions/schemas/user-action-completion.schema';
import {
  UserAction,
  UserActionDocument,
} from 'src/user-actions/schemas/user-action.schema';

/**
 * Service to track and trigger achievements based on user actions
 */
@Injectable()
export class AchievementTrackerService {
  private readonly logger = new Logger(AchievementTrackerService.name);

  constructor(
    private readonly achievementsService: AchievementsService,
    @InjectModel(UserActionCompletion.name)
    private userActionCompletionModel: Model<UserActionCompletionDocument>,
    @InjectModel(UserAction.name)
    private userActionModel: Model<UserActionDocument>,
  ) {}

  /**
   * Called when user completes their first goal ever
   */
  async onFirstGoalCompletion(userId: string, actionId: string) {
    await this.achievementsService.checkAndAwardAchievement(
      userId,
      'first_step',
      { goalCount: 1 },
      actionId,
    );
  }

  /**
   * Called when user completes a goal
   * Checks for milestone achievements
   */
  async onGoalCompletion(
    userId: string,
    actionId: string,
    completionCount?: number,
  ) {
    console.log("🚀 ~ AchievementTrackerService ~ onGoalCompletion ~ completionCount:", completionCount)
    let totalCompletions: number;

    if (completionCount !== undefined) {
      // If completion count is passed, use it
      totalCompletions = completionCount;
    } else {
      // Otherwise, calculate total from all user actions
      const userActions = await this.userActionModel
        .find({
          user_id: new Types.ObjectId(userId),
        })
        .select('completion_count')
        .lean();

      totalCompletions = userActions.reduce(
        (sum, action) => sum + (action.completion_count || 0),
        0,
      );
    }

    this.logger.log(
      `User ${userId} has completed ${totalCompletions} total goals`,
    );

    // Check milestone achievements
    if (totalCompletions === 1) {
      await this.onFirstGoalCompletion(userId, actionId);
    } else if (totalCompletions === 10) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'goal_getter',
        { goalCount: 10 },
        actionId,
      );
    } else if (totalCompletions === 50) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'goal_champion',
        { goalCount: 50 },
        actionId,
      );
    }
  }

  /**
   * Called when user marks day as complete
   * Checks for streak-based achievements
   */
  async onDayComplete(userId: string) {
    const { dailyStreak } = await this.getGoalStreak(userId);

    // Check streak achievements
    if (dailyStreak === 3) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'streak_3',
        { streakCount: 3 },
      );
    } else if (dailyStreak === 7) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'streak_7',
        { streakCount: 7 },
      );

      // Also check for Perfect Week
      await this.checkPerfectWeek(userId);
    } else if (dailyStreak === 30) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'streak_30',
        { streakCount: 30 },
      );
    }
  }

  /**
   * Check if user has a perfect week (all goals completed every day)
   */
  private async checkPerfectWeek(userId: string) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const completions = await this.userActionCompletionModel
      .find({
        user_id: new Types.ObjectId(userId),
        completed_at: { $gte: sevenDaysAgo },
      })
      .lean();

    // Check if there's a completion for each of the last 7 days
    const uniqueDays = new Set(
      completions.map((c) => c.completed_at.toISOString().split('T')[0]),
    );

    if (uniqueDays.size >= 7) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'perfect_week',
        { perfectDays: 7 },
      );
    }
  }

  /**
   * Called when user accepts an AI suggestion
   */
  async onAISuggestionAccepted(
    userId: string,
    suggestionType: 'create' | 'update' | 'encourage' | 'bonus',
    suggestionId: string,
  ) {
    // First acceptance
    await this.achievementsService.checkAndAwardAchievement(
      userId,
      'ai_first_accept',
      { suggestionType, acceptanceCount: 1 },
      undefined,
      suggestionId,
    );

    // Type-specific achievements
    if (suggestionType === 'update') {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'ai_upgrade_accept',
        { suggestionType },
        undefined,
        suggestionId,
      );
    } else if (suggestionType === 'create') {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'ai_new_accept',
        { suggestionType },
        undefined,
        suggestionId,
      );
    }

    // Note: For 'ai_engaged' (5 acceptances) and 'ai_bonus_complete',
    // you'd need to query and count accepted suggestions
  }

  /**
   * Called when user completes a bonus goal
   */
  async onBonusGoalComplete(userId: string, actionId: string) {
    await this.achievementsService.checkAndAwardAchievement(
      userId,
      'ai_bonus_complete',
      { bonusCompleted: true },
      actionId,
    );
  }

  /**
   * Called when user accepts multiple AI suggestions (5+)
   */
  async onMultipleAISuggestionsAccepted(userId: string, count: number) {
    if (count >= 5) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'ai_engaged',
        { acceptanceCount: count },
      );
    }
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

  /**
   * Batch check for a user - useful for migration or catchup
   */
  async recheckAllAchievements(userId: string) {
    this.logger.log(`Rechecking all achievements for user ${userId}`);

    // Get user stats
    const totalCompletions =
      await this.userActionCompletionModel.countDocuments({
        user_id: new Types.ObjectId(userId),
      });

    const { dailyStreak } = await this.getGoalStreak(userId);

    // Check milestone achievements
    if (totalCompletions >= 1) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'first_step',
        { goalCount: 1 },
      );
    }
    if (totalCompletions >= 10) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'goal_getter',
        { goalCount: 10 },
      );
    }
    if (totalCompletions >= 50) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'goal_champion',
        { goalCount: 50 },
      );
    }

    // Check streak achievements
    if (dailyStreak >= 3) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'streak_3',
        { streakCount: 3 },
      );
    }
    if (dailyStreak >= 7) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'streak_7',
        { streakCount: 7 },
      );
      await this.checkPerfectWeek(userId);
    }
    if (dailyStreak >= 30) {
      await this.achievementsService.checkAndAwardAchievement(
        userId,
        'streak_30',
        { streakCount: 30 },
      );
    }

    this.logger.log(`Finished rechecking achievements for user ${userId}`);
  }
}
