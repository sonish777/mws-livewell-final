// src/achievements/achievements.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Achievement, AchievementDocument } from './schemas/achievement.schema';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import {
  UserAchievement,
  UserAchievementDocument,
} from './schemas/user-achievement.schema';
import { UsersService } from 'src/users/users.service';

export interface AchievementEarnedEvent {
  userId: string;
  achievement: AchievementDocument;
  metadata?: any;
}

@Injectable()
export class AchievementsService {
  private readonly logger = new Logger(AchievementsService.name);

  constructor(
    @InjectModel(Achievement.name)
    private achievementModel: Model<AchievementDocument>,

    @InjectModel(UserAchievement.name)
    private userAchievementModel: Model<UserAchievementDocument>,

    @InjectQueue('notifications')
    private notificationsQueue: Queue,

    private readonly userService: UsersService,
  ) {}

  /**
   * Initialize default achievements in the database
   * Call this once during setup or in a migration
   */
  async seedAchievements() {
    const achievements = [
      // ===== Getting Started =====
      {
        key: 'first_step',
        title: 'First Step',
        description: 'Complete your very first goal',
        type: 'milestone',
        category: 'getting_started',
        icon: '👣',
        points: 10,
        criteria: { goalCompletions: 1 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'ai_first_accept',
        title: 'Open to Suggestions',
        description: 'Accept your first AI-suggested goal',
        type: 'ai_suggestion',
        category: 'getting_started',
        icon: '🤝',
        points: 15,
        criteria: { suggestionsAccepted: 1 },
        is_active: true,
        is_hidden: false,
      },

      // ===== Consistency =====
      {
        key: 'streak_3',
        title: '3-Day Streak',
        description: 'Complete your daily goals for 3 days in a row',
        type: 'streak',
        category: 'consistency',
        icon: '🔥',
        points: 20,
        criteria: { streakDays: 3 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'streak_7',
        title: '7-Day Streak',
        description: 'Complete your daily goals for a full week',
        type: 'streak',
        category: 'consistency',
        icon: '⭐',
        points: 50,
        criteria: { streakDays: 7 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'perfect_week',
        title: 'Perfect Week',
        description: 'Complete all goals every day for a week',
        type: 'streak',
        category: 'consistency',
        icon: '💯',
        points: 75,
        criteria: { perfectDays: 7 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'streak_30',
        title: 'Monthly Master',
        description: 'Maintain a 30-day streak',
        type: 'streak',
        category: 'consistency',
        icon: '🏆',
        points: 150,
        criteria: { streakDays: 30 },
        is_active: true,
        is_hidden: false,
      },

      // ===== Growth =====
      {
        key: 'goal_getter',
        title: 'Goal Getter',
        description: 'Complete 10 goals',
        type: 'milestone',
        category: 'growth',
        icon: '🎯',
        points: 30,
        criteria: { goalCompletions: 10 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'goal_champion',
        title: 'Goal Champion',
        description: 'Complete 50 goals',
        type: 'milestone',
        category: 'growth',
        icon: '🥇',
        points: 100,
        criteria: { goalCompletions: 50 },
        is_active: true,
        is_hidden: false,
      },

      // ===== Engagement with AI =====
      {
        key: 'ai_upgrade_accept',
        title: 'Level Up',
        description: 'Accept an AI suggestion to upgrade an existing goal',
        type: 'ai_suggestion',
        category: 'engagement',
        icon: '📈',
        points: 25,
        criteria: { suggestionType: 'update', suggestionsAccepted: 1 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'ai_new_accept',
        title: 'Explorer',
        description: 'Accept an AI suggestion for a new goal',
        type: 'ai_suggestion',
        category: 'engagement',
        icon: '🧭',
        points: 25,
        criteria: { suggestionType: 'create', suggestionsAccepted: 1 },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'ai_bonus_complete',
        title: 'Bonus Star',
        description: 'Complete a bonus challenge suggested by AI',
        type: 'ai_suggestion',
        category: 'engagement',
        icon: '⚡',
        points: 40,
        criteria: { suggestionType: 'bonus' },
        is_active: true,
        is_hidden: false,
      },
      {
        key: 'ai_engaged',
        title: 'AI Collaborator',
        description: 'Accept 5 AI suggestions',
        type: 'ai_suggestion',
        category: 'engagement',
        icon: '🤖',
        points: 60,
        criteria: { suggestionsAccepted: 5 },
        is_active: true,
        is_hidden: false,
      },
    ];

    for (const achievement of achievements) {
      await this.achievementModel.findOneAndUpdate(
        { key: achievement.key },
        achievement,
        { upsert: true, new: true },
      );
    }

    this.logger.log(`Seeded ${achievements.length} achievements`);
    return { message: `Seeded ${achievements.length} achievements` };
  }

  /**
   * Check and award achievement to user if criteria met
   * Returns the user achievement if awarded, null if already exists
   */
  async checkAndAwardAchievement(
    userId: string,
    achievementKey: string,
    metadata?: any,
    relatedActionId?: string,
    relatedSuggestionId?: string,
  ): Promise<UserAchievementDocument | null> {
    const achievement = await this.achievementModel
      .findOne({
        key: achievementKey,
      })
      .lean();

    if (!achievement) {
      this.logger.warn(`Achievement not found: ${achievementKey}`);
      return null;
    }

    // Check if user already has this achievement
    const existing = await this.userAchievementModel.findOne({
      user_id: new Types.ObjectId(userId),
      achievement_id: achievement._id,
    });

    if (existing) {
      this.logger.debug(
        `User ${userId} already has achievement: ${achievementKey}`,
      );
      return null; // Already earned
    }

    // Award the achievement
    const userAchievement = new this.userAchievementModel({
      user_id: new Types.ObjectId(userId),
      achievement_id: achievement._id,
      earned_at: new Date(),
      seen: false,
      related_action_id: relatedActionId
        ? new Types.ObjectId(relatedActionId)
        : undefined,
      related_suggestion_id: relatedSuggestionId
        ? new Types.ObjectId(relatedSuggestionId)
        : undefined,
      metadata,
    });

    await userAchievement.save();

    this.logger.log(
      `🎉 Achievement earned: ${achievementKey} by user ${userId}`,
    );

    // Queue notification (optional - only if you want push notifications)
    try {
      const user = await this.userService.findById(new Types.ObjectId(userId));
      await this.notificationsQueue.add('achievement-earned', {
        userId,
        fcmToken: user?.fcmToken,
        achievementId: achievement._id.toString(),
        title: achievement.title,
        description: achievement.description,
        icon: achievement.icon,
        points: achievement.points,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to queue achievement notification: ${error.message}`,
      );
    }

    return userAchievement;
  }

  /**
   * Get all achievements earned by a user
   */
  async getUserAchievements(userId: string) {
    return this.userAchievementModel
      .find({ user_id: new Types.ObjectId(userId) })
      .populate('achievement_id')
      .sort({ earned_at: -1 })
      .lean();
  }

  /**
   * Get user's unseen achievements (for badge notifications)
   */
  async getUnseenAchievements(userId: string) {
    return this.userAchievementModel
      .find({
        user_id: new Types.ObjectId(userId),
        seen: false,
      })
      .populate('achievement_id')
      .sort({ earned_at: -1 })
      .lean();
  }

  /**
   * Mark achievements as seen
   */
  async markAchievementsSeen(userId: string, achievementIds: string[]) {
    const result = await this.userAchievementModel.updateMany(
      {
        user_id: new Types.ObjectId(userId),
        _id: { $in: achievementIds.map((id) => new Types.ObjectId(id)) },
      },
      { $set: { seen: true } },
    );

    this.logger.log(
      `Marked ${result.modifiedCount} achievements as seen for user ${userId}`,
    );
    return result;
  }

  /**
   * Get user's total points from all achievements
   */
  async getUserPoints(userId: string): Promise<number> {
    const achievements = await this.userAchievementModel
      .find({ user_id: new Types.ObjectId(userId) })
      .populate('achievement_id')
      .lean();

    return achievements.reduce((total, ua: any) => {
      return total + (ua.achievement_id?.points || 0);
    }, 0);
  }

  /**
   * Get available achievements (not yet earned by user)
   */
  async getAvailableAchievements(userId: string) {
    const earnedAchievements = await this.userAchievementModel
      .find({ user_id: new Types.ObjectId(userId) })
      .select('achievement_id')
      .lean();

    const earnedIds = earnedAchievements.map((ua) =>
      ua.achievement_id.toString(),
    );

    return this.achievementModel
      .find({
        _id: { $nin: earnedIds },
        is_active: true,
        is_hidden: false,
      })
      .lean();
  }

  /**
   * Get achievement progress statistics
   */
  async getAchievementProgress(userId: string) {
    const total = await this.achievementModel.countDocuments({
      is_active: true,
      is_hidden: false,
    });

    const earned = await this.userAchievementModel.countDocuments({
      user_id: new Types.ObjectId(userId),
    });

    return {
      total,
      earned,
      percentage: total > 0 ? Math.round((earned / total) * 100) : 0,
    };
  }

  /**
   * Get all achievements (for admin or display purposes)
   */
  async getAllAchievements() {
    return this.achievementModel.find({ is_active: true }).lean();
  }

  /**
   * Get achievement by key
   */
  async getAchievementByKey(key: string) {
    return this.achievementModel.findOne({ key }).lean();
  }

  /**
   * Check if user has specific achievement
   */
  async hasAchievement(
    userId: string,
    achievementKey: string,
  ): Promise<boolean> {
    const achievement = await this.achievementModel.findOne({
      key: achievementKey,
    });
    if (!achievement) return false;

    const userAchievement = await this.userAchievementModel.findOne({
      user_id: new Types.ObjectId(userId),
      achievement_id: achievement._id,
    });

    return !!userAchievement;
  }
}
