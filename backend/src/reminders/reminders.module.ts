import { Module } from '@nestjs/common';
import { RemindersController } from './reminders.controller';
import { RemindersService } from './reminders.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Reminder, ReminderSchema } from './schemas/reminder.schema';
import { UsersModule } from 'src/users/users.module';
import { BullModule } from '@nestjs/bull';
import { RemindersCronService } from './reminders-cron.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reminder.name, schema: ReminderSchema },
    ]),
    BullModule.registerQueue({
      name: 'notifications',
    }),
    UsersModule,
  ],
  controllers: [RemindersController],
  providers: [RemindersService, RemindersCronService],
  exports: [RemindersService],
})
export class RemindersModule {}
