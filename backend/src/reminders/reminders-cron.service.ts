import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { InjectQueue } from '@nestjs/bull';
import { Model } from 'mongoose';
import type { Queue } from 'bull';
import { Reminder, ReminderDocument } from './schemas/reminder.schema';
import { UserDocument } from 'src/users/user.schema';
import { UsersService } from 'src/users/users.service';
import axios from 'axios';

@Injectable()
export class RemindersCronService {
  private readonly logger = new Logger(RemindersCronService.name);

  constructor(
    @InjectModel(Reminder.name)
    private reminderModel: Model<ReminderDocument>,
    @InjectQueue('notifications') private notificationsQueue: Queue, // ✅ queue name
    private readonly usersService: UsersService,
  ) {}

  // Runs every minute
  @Cron(CronExpression.EVERY_MINUTE)
  async handleCron() {
    this.logger.log('=========== RemindersCronService ===========');
    const now = new Date();

    // Find reminders that are due and not sent yet
    const dueReminders = await this.reminderModel
      .find({
        sent: false,
        date_time: { $lte: now },
      })
      .populate<{ user_id: UserDocument }>('user_id') // so we can get the user’s FCM token
      .exec();

    if (dueReminders.length > 0) {
      this.logger.log(`Found ${dueReminders.length} due reminders`);

      for (const reminder of dueReminders) {
        if (!reminder.user_id) continue;

        // Push to queue
        await this.notificationsQueue.add('send-reminder', {
          userId: reminder.user_id._id,
          fcmToken: reminder.user_id.fcmToken, // you need this in your User schema
          title: 'Reminder',
          message: reminder.title,
          reminderId: reminder._id,
        });

        // Mark as sent
        reminder.sent = true;
        await reminder.save();
      }
    }
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async handleAutoSendingNudges() {
    this.logger.log('=========== NudgesCronService ===========');

    // let users = await this.usersService.getUsersWithFcm(1, [
    //   'Jc1bAI1ihQfJAuVpFoTOUh5qRpG3',
    // ]);
    // this.logger.log(`Found ${users.length} users to nudge`);
    // users = [];
    // for (const user of users) {
    //   try {
    //     console.log("🚀 Sending notification this user:", user)
    //     // Call the AI nudges endpoint for this user
    //     const response = await axios.post(
    //       `${process.env.AI_SERVER_BASE_URL}/nudges`,
    //       {
    //         uid: user.uid,
    //       },
    //     );
    //     console.log("🚀 ~ RemindersCronService ~ handleAutoSendingNudges ~ response:", response)

    //     const nudges: string = response.data.nudges;
    //     if (!nudges) continue;

    //     // Push the notification to the queue
    //     await this.notificationsQueue.add('send-reminder', {
    //       userId: user._id,
    //       fcmToken: user.fcmToken,
    //       title: 'Your Health Nudge',
    //       message: nudges,
    //     });
    //   } catch (err) {
    //     console.log("🚀 ~ RemindersCronService ~ handleAutoSendingNudges ~ err:", err)
    //     this.logger.error(
    //       `Failed to generate/send nudge for user ${user._id}`,
    //       err,
    //     );
    //   }
    // }
  }
}
