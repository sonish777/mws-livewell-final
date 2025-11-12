import { Controller, Post, Param, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { UserEventsService } from './user-events.service';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('event-interests')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class UserEventsController {
  constructor(private readonly interestService: UserEventsService) {}

  @Post(':eventId/toggle')
  async toggleInterest(@Param('eventId') eventId: string, @Req() req) {
    const userId = req.user._id;

    // Check if interest exists directly in DB
    const existing = await this.interestService.findByUserAndEvent(
      userId,
      eventId,
    );

    if (existing) {
      // Exists → remove it
      await this.interestService.removeInterest(userId, eventId);
      return { status: 'removed' };
    } else {
      // Not exists → create it
      await this.interestService.markInterest(userId, eventId, 'interested');
      return { status: 'added' };
    }
  }
}
