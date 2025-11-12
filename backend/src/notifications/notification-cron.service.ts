// notifications/notifications-cron.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { InteractionLogsService } from 'src/interaction-logs/interaction-logs.service';
import { InjectModel } from '@nestjs/mongoose';
import {
  NotificationLog,
  NotificationLogDocument,
} from './notification-log.schema';
import { Model, Types } from 'mongoose';
import dayjs from 'dayjs';

@Injectable()
export class NotificationsCronService {
  private readonly logger = new Logger(NotificationsCronService.name);

  constructor(
    @InjectQueue('notifications') private notificationsQueue: Queue,
    private readonly interactionLogService: InteractionLogsService,
    @InjectModel(NotificationLog.name)
    private readonly notificationLogModel: Model<NotificationLogDocument>,
  ) { }

  // Runs every hour (adjust as needed)
  @Cron(CronExpression.EVERY_MINUTE)
  async sendInactiveUserNotifications() {
    this.logger.log('Checking for inactive users...');

    const inactiveUsers = await this.interactionLogService.getInactiveUsers(5);
    for (const user of inactiveUsers) {
      if (!user.fcmToken) continue;
      console.log('User', user);
      const recentNotification = await this.notificationLogModel.findOne({
        user_id: user._id,
        type: 'inactive',
        sentAt: { $gte: dayjs().startOf('day').toDate() },
      });
      console.log('Recent notification', recentNotification);
      if (recentNotification) continue;

      await this.notificationsQueue.add('send-reminder', {
        userId: user._id,
        fcmToken: user.fcmToken,
        title: 'We miss you!',
        message:
          'You haven’t completed any goals recently. Come back and stay on track!',
      });
      await this.notificationLogModel.create({
        user_id: user._id,
        type: 'inactive',
        sentAt: new Date(),
      });
    }

    this.logger.log(
      `Sent notifications to ${inactiveUsers.length} inactive users`,
    );
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async sendPendingGoalsNotifications() {
    this.logger.log('Checking for users with pending goals...');

    const usersWithPendingGoals =
      await this.interactionLogService.getUsersWithPendingGoals(); // implement this

    const now = new Date();

    for (const user of usersWithPendingGoals) {
      if (!user.fcmToken) continue;

      // Check if pending goal notification already sent today
      const recentNotification = await this.notificationLogModel.findOne({
        user_id: user._id,
        type: 'pending_goal',
        sentAt: { $gte: dayjs().startOf('day').toDate() },
      });

      if (recentNotification) continue;

      await this.notificationsQueue.add('send-reminder', {
        userId: user._id,
        fcmToken: user.fcmToken,
        title: 'Pending Goals Reminder',
        message: 'You have goals due today. Complete them to stay on track!',
      });

      await this.notificationLogModel.create({
        user_id: new Types.ObjectId(user.id),
        type: 'pending_goal',
        sentAt: now,
      });
    }

    this.logger.log(
      `Sent notifications to ${usersWithPendingGoals.length} users with pending goals`,
    );
  }
}
