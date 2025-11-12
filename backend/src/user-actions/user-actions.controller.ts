// src/user-actions/user-actions.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserActionsService } from './user-actions.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { ParamIdDto } from './dto/params-id.dto';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { UserActionsCompletionService } from './user-actions-completion.service';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('user-actions')
@ApiBearerAuth()
@UseGuards(AuthGuard, OnboardingCompleteGuard)
export class UserActionsController {
  constructor(
    private readonly userActionsService: UserActionsService,
    private readonly userActionsCompletionService: UserActionsCompletionService,
  ) {}

  @Get('active')
  async getDashboardActions(@Req() req) {
    const userId = req.user._id; // from auth middleware
    return this.userActionsService.getAllUserActions(userId);
  }

  @Get('daily-streak')
  async getDailyStreak(@Req() req) {
    return this.userActionsCompletionService.getGoalStreak(req.user.id);
  }

  @Patch(':id/complete')
  async completeAction(@Param() params: ParamIdDto, @Req() req) {
    const userId = req.user._id;
    return this.userActionsService.completeAction(params.id, userId);
  }

  @Patch(':id/progress')
  async updateProgress(
    @Param() params: ParamIdDto,
    @Body() body: UpdateProgressDto,
    @Req() req,
  ) {
    const userId = req.user._id;
    return this.userActionsService.updateProgress(
      params.id,
      userId,
      body.progress,
    );
  }

  @Post('mark-completed')
  async markGoalsComplete(@Req() req) {
    const userId = req.user._id;
    const result = await this.userActionsService.completeGoalIfEligible(userId);

    return result;
  }
}
