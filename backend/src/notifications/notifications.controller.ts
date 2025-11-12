import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto } from './dto/send-notification.dto';
import { AuthGuard } from 'src/auth/auth-guard';
import { RegisterTokenDto } from './dto/register-token.dto';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@ApiTags('Notifications')
@Controller('notifications')
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('send')
  async sendNotification(@Body() body: SendNotificationDto) {
    return this.notificationsService.sendNotificationToToken(
      body.token,
      body.title,
      body.message,
    );
  }

  @Post('fcm-token/register')
  @UseGuards(AuthGuard)
  async registerFCMToken(@Body() body: RegisterTokenDto, @Req() req) {
    const uid = req.user.uid;
    return this.notificationsService.registerToken(uid, body.token);
  }
}
