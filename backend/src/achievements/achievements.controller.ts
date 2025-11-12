// src/achievements/achievements.controller.ts
import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AchievementsService } from './achievements.service';
import { AchievementTrackerService } from './achievement-tracker.service';
import { AuthGuard } from 'src/auth/auth-guard';
import { ApiBearerAuth, ApiExcludeEndpoint } from '@nestjs/swagger';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('achievements')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class AchievementsController {
  constructor(
    private readonly achievementsService: AchievementsService,
    private readonly trackerService: AchievementTrackerService,
  ) {}

  /**
   * Get all achievements earned by a user with summary stats
   * GET /achievements/user/
   */
  @Get('user')
  async getUserAchievements(@Req() req) {
    const achievements = await this.achievementsService.getUserAchievements(
      req.user.id,
    );
    const points = await this.achievementsService.getUserPoints(req.user.id);
    const progress = await this.achievementsService.getAchievementProgress(
      req.user.id,
    );

    return {
      achievements,
      totalPoints: points,
      progress,
    };
  }

  /**
   * Get unseen achievements (for badge notifications)
   * GET /achievements/user//unseen
   */
  @Get('user/unseen')
  @ApiExcludeEndpoint()
  async getUnseenAchievements(@Req() req) {
    const unseenAchievements =
      await this.achievementsService.getUnseenAchievements(req.user.id);

    return {
      count: unseenAchievements.length,
      achievements: unseenAchievements,
    };
  }

  /**
   * Mark achievements as seen (call after showing notification to user)
   * POST /achievements/user//mark-seen
   * Body: { achievementIds: string[] }
   */
  @Post('user/mark-seen')
  @ApiExcludeEndpoint()
  @HttpCode(HttpStatus.OK)
  async markAchievementsSeen(
    @Req() req,
    @Body() body: { achievementIds: string[] },
  ) {
    if (!body.achievementIds || body.achievementIds.length === 0) {
      return {
        message: 'No achievement IDs provided',
        markedCount: 0,
      };
    }

    await this.achievementsService.markAchievementsSeen(
      req.user.id,
      body.achievementIds,
    );

    return {
      message: 'Achievements marked as seen',
      markedCount: body.achievementIds.length,
    };
  }

  /**
   * Get all available achievements (not yet earned - shows locked achievements)
   * GET /achievements/user//available
   */
  @Get('user/available')
  @ApiExcludeEndpoint()
  async getAvailableAchievements(@Req() req) {
    const available = await this.achievementsService.getAvailableAchievements(
      req.user.id,
    );

    return {
      count: available.length,
      achievements: available,
    };
  }

  /**
   * Get user's total points
   * GET /achievements/user//points
   */
  @Get('user/points')
  async getUserPoints(@Req() req) {
    const points = await this.achievementsService.getUserPoints(req.user.id);

    return {
      points,
      userId: req.user.id,
    };
  }

  /**
   * Get detailed achievement statistics for a user
   * GET /achievements/user//stats
   */
  @Get('user/stats')
  @ApiExcludeEndpoint()
  async getAchievementStats(@Req() req) {
    const achievements = await this.achievementsService.getUserAchievements(
      req.user.id,
    );
    const points = await this.achievementsService.getUserPoints(req.user.id);
    const progress = await this.achievementsService.getAchievementProgress(
      req.user.id,
    );

    // Group achievements by category
    const byCategory = achievements.reduce((acc: any, ua: any) => {
      const category = ua.achievement_id?.category || 'other';
      if (!acc[category]) {
        acc[category] = {
          count: 0,
          points: 0,
          achievements: [],
        };
      }
      acc[category].count++;
      acc[category].points += ua.achievement_id?.points || 0;
      acc[category].achievements.push(ua);
      return acc;
    }, {});

    // Group achievements by type
    const byType = achievements.reduce((acc: any, ua: any) => {
      const type = ua.achievement_id?.type || 'other';
      if (!acc[type]) {
        acc[type] = {
          count: 0,
          points: 0,
          achievements: [],
        };
      }
      acc[type].count++;
      acc[type].points += ua.achievement_id?.points || 0;
      acc[type].achievements.push(ua);
      return acc;
    }, {});

    // Recent achievements (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentAchievements = achievements.filter(
      (ua: any) => new Date(ua.earned_at) >= sevenDaysAgo,
    );

    // Recent achievements (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const monthlyAchievements = achievements.filter(
      (ua: any) => new Date(ua.earned_at) >= thirtyDaysAgo,
    );

    return {
      totalPoints: points,
      totalAchievements: achievements.length,
      progress,
      byCategory,
      byType,
      recentAchievements: {
        lastWeek: recentAchievements,
        lastMonth: monthlyAchievements,
      },
    };
  }

  /**
   * Get all achievements (master list - for display purposes)
   * GET /achievements/all
   */
  @Get('all')
  async getAllAchievements() {
    const achievements = await this.achievementsService.getAllAchievements();

    return {
      count: achievements.length,
      achievements,
    };
  }

  /**
   * Check if user has a specific achievement
   * GET /achievements/user//has/:achievementKey
   */
  @Get('user//has/:achievementKey')
  @ApiExcludeEndpoint()
  async hasAchievement(
    @Req() req,
    @Param('achievementKey') achievementKey: string,
  ) {
    const hasIt = await this.achievementsService.hasAchievement(
      req.user.id,
      achievementKey,
    );

    return {
      userId: req.user.id,
      achievementKey,
      hasAchievement: hasIt,
    };
  }

  /**
   * Seed achievements into the database
   * POST /achievements/seed
   *
   * Call this once during setup or in a migration
   */
  @Post('seed')
  @ApiExcludeEndpoint()
  @HttpCode(HttpStatus.CREATED)
  async seedAchievements() {
    const result = await this.achievementsService.seedAchievements();
    return result;
  }
}
