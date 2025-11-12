import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Checkin,
  CheckinDocument,
} from 'src/check-ins/schemas/check-in.schema';
import {
  UserActionCompletion,
  UserActionCompletionDocument,
} from 'src/user-actions/schemas/user-action-completion.schema';
import {
  UserAchievement,
  UserAchievementDocument,
} from 'src/achievements/schemas/user-achievement.schema';
import { getWeekRange } from 'src/common/utils/date.util';
import { User, UserDocument } from 'src/users/user.schema';

export interface AchievementBadge {
  key: string;
  title: string;
  icon: string;
  points: number;
  category: string;
}

export interface WeeklyLeaderboardEntry {
  userId: string;
  name: string;
  rank: number;
  checkinsThisWeek: number;
  goalsCompletedThisWeek: number;
  score: number;
  achievementPoints: number;
  totalAchievements: number;
  topBadges: AchievementBadge[];
  isCurrentUser: boolean;
}

export interface AllTimeLeaderboardEntry {
  userId: string;
  name: string;
  rank: number;
  achievementPoints: number;
  totalAchievements: number;
  badges: AchievementBadge[];
  isCurrentUser: boolean;
}

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectModel(Checkin.name)
    private readonly checkinModel: Model<CheckinDocument>,

    @InjectModel(UserActionCompletion.name)
    private readonly userActionCompletionModel: Model<UserActionCompletionDocument>,

    @InjectModel(UserAchievement.name)
    private readonly userAchievementModel: Model<UserAchievementDocument>,

    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) { }

  /**
   * Weekly leaderboard - based on this week's activities only
   * Score = check-ins + goals completed
   * Resets every week - everyone starts fresh!
   * Shows top 3 badges for each user
   * Includes ALL users (even with 0 activity)
   */
  async getWeeklyLeaderboard(userId: string) {
    const { start, end } = getWeekRange(new Date());

    // Get ALL users who completed onboarding first
    const users = await this.userModel
      .find({ onboarding_completed: true })
      .select('_id name')
      .lean();

    // Aggregate check-ins per user for this week
    const checkinAgg = await this.checkinModel.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      { $group: { _id: '$user_id', checkins: { $sum: 1 } } },
    ]);

    // Aggregate goal completions per user for this week
    const goalAgg = await this.userActionCompletionModel.aggregate([
      { $match: { completed_at: { $gte: start, $lte: end } } },
      { $group: { _id: '$user_id', goalsCompleted: { $sum: 1 } } },
    ]);

    // Get user achievements with details
    const userAchievements = await this.userAchievementModel
      .find()
      .populate('achievement_id')
      .lean();

    // Group achievements by user
    const userAchievementMap = new Map<string, any[]>();
    userAchievements.forEach((ua: any) => {
      const uid = ua.user_id.toString();
      if (!userAchievementMap.has(uid)) {
        userAchievementMap.set(uid, []);
      }
      userAchievementMap.get(uid)!.push(ua);
    });

    // Convert aggregates to maps
    const checkinMap = new Map(
      checkinAgg.map((c) => [c._id.toString(), c.checkins]),
    );
    const goalMap = new Map(
      goalAgg.map((g) => [g._id.toString(), g.goalsCompleted]),
    );

    const leaderboard: WeeklyLeaderboardEntry[] = users.map((u) => {
      const uid = u._id.toString();
      const checkins = checkinMap.get(uid) ?? 0;
      const goalsCompleted = goalMap.get(uid) ?? 0;

      // Get user's achievements
      const achievements = userAchievementMap.get(uid) ?? [];

      // Calculate total achievement points
      const achievementPoints = achievements.reduce(
        (sum, ua) => sum + (ua.achievement_id?.points || 0),
        0,
      );

      // Get top 3 highest-value badges
      const topBadges = achievements
        .map((ua) => ({
          key: ua.achievement_id?.key || '',
          title: ua.achievement_id?.title || '',
          icon: ua.achievement_id?.icon || '',
          points: ua.achievement_id?.points || 0,
          category: ua.achievement_id?.category || '',
        }))
        .sort((a, b) => b.points - a.points);

      // Score based only on this week's activities
      const score = checkins + goalsCompleted;

      return {
        userId: uid,
        name: u.name,
        rank: 0,
        checkinsThisWeek: checkins,
        goalsCompletedThisWeek: goalsCompleted,
        score,
        achievementPoints,
        totalAchievements: achievements.length,
        topBadges,
        isCurrentUser: uid === userId,
      };
    });

    // Sort by weekly score (highest first)
    leaderboard.sort((a, b) => b.score - a.score);

    // Assign ranks
    leaderboard.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    return {
      type: 'weekly',
      start,
      end,
      leaderboard,
    };
  }

  /**
   * All-time leaderboard - based on total achievement points
   * Rewards long-term engagement and milestone completion
   * Shows all badges earned by each user
   */
  async getAllTimeLeaderboard(userId: string) {
    // Get all user achievements with populated achievement details
    const userAchievements = await this.userAchievementModel
      .find()
      .populate('achievement_id')
      .lean();

    // Group achievements by user
    const userAchievementMap = new Map<string, any[]>();
    userAchievements.forEach((ua: any) => {
      const uid = ua.user_id.toString();
      if (!userAchievementMap.has(uid)) {
        userAchievementMap.set(uid, []);
      }
      userAchievementMap.get(uid)!.push(ua);
    });

    // Get all users who completed onboarding
    const users = await this.userModel
      .find({ onboarding_completed: true })
      .select('_id name')
      .lean();

    const leaderboard: AllTimeLeaderboardEntry[] = users.map((u) => {
      const uid = u._id.toString();
      const achievements = userAchievementMap.get(uid) ?? [];

      // Calculate total achievement points
      const achievementPoints = achievements.reduce(
        (sum, ua) => sum + (ua.achievement_id?.points || 0),
        0,
      );

      // Get all badges, sorted by points (highest first)
      const badges = achievements
        .map((ua) => ({
          key: ua.achievement_id?.key || '',
          title: ua.achievement_id?.title || '',
          icon: ua.achievement_id?.icon || '',
          points: ua.achievement_id?.points || 0,
          category: ua.achievement_id?.category || '',
        }))
        .sort((a, b) => b.points - a.points);

      return {
        userId: uid,
        name: u.name,
        rank: 0,
        achievementPoints,
        totalAchievements: achievements.length,
        badges,
        isCurrentUser: uid === userId,
      };
    });

    // Sort by achievement points (highest first)
    leaderboard.sort((a, b) => b.achievementPoints - a.achievementPoints);

    // Assign ranks
    leaderboard.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    return {
      type: 'all-time',
      leaderboard,
    };
  }
}