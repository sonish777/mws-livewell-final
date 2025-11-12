import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { UsersModule } from 'src/users/users.module';
import { InteractionLogsModule } from 'src/interaction-logs/interaction-logs.module';
import { NotificationsCronService } from './notification-cron.service';
import { BullModule } from '@nestjs/bull';
import { MongooseModule } from '@nestjs/mongoose';
import {
  NotificationLog,
  NotificationLogSchema,
} from './notification-log.schema';

@Module({
  imports: [
    UsersModule,
    InteractionLogsModule,
    BullModule.registerQueue({
      name: 'notifications',
    }),
    MongooseModule.forFeature([
      { name: NotificationLog.name, schema: NotificationLogSchema },
    ]),
  ],
  providers: [NotificationsService, NotificationsCronService],
  controllers: [NotificationsController],
})
export class NotificationsModule {}
