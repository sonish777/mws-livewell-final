import { Controller, Post, Get, Body, Req, UseGuards } from '@nestjs/common';
import { CheckinsService } from './check-ins.service';
import { CreateCheckinDto } from './dto/create-check-in.dto';
import { AuthGuard } from 'src/auth/auth-guard';
import { ApiBearerAuth } from '@nestjs/swagger';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('checkins')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class CheckinsController {
  constructor(private readonly checkinsService: CheckinsService) {}

  @Post()
  async createOrUpdateCheckin(@Req() req, @Body() body: CreateCheckinDto) {
    const userId = req.user._id;
    const checkin = await this.checkinsService.upsertCheckin(userId, body);

    return {
      message: 'Check-in updated',
      checkedIn: true,
      checkin,
    };
  }

  @Get('today')
  async getTodayCheckin(@Req() req) {
    const userId = req.user._id;
    const checkin = await this.checkinsService.getTodayCheckin(userId);
    return {
      checkedIn: !!checkin,
      checkin,
    };
  }
}
