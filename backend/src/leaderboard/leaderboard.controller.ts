// src/leaderboard/leaderboard.controller.ts
import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { LeaderboardService } from './leaderboard.service';
import { AuthGuard } from 'src/auth/auth-guard';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('leaderboard')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get('weekly')
  async getWeeklyLeaderboard(@Req() req) {
    return this.leaderboardService.getWeeklyLeaderboard(req.user.id);
  }

  @Get('all-time')
  @ApiOperation({ 
    summary: 'Get all-time leaderboard',
    description: 'Leaderboard based on total achievement points earned. Rewards long-term consistency and milestone completion.'
  })
  async getAllTimeLeaderboard(@Req() req) {
    return this.leaderboardService.getAllTimeLeaderboard(req.user.id);
  }
}
