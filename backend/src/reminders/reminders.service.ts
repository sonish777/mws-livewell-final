import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Reminder, ReminderDocument } from './schemas/reminder.schema';
import { CreateReminderDto } from './dtos/create-reminder.dto';

@Injectable()
export class RemindersService {
  constructor(
    @InjectModel(Reminder.name) private reminderModel: Model<ReminderDocument>,
  ) {}

  async createReminder(userId: string, dto: CreateReminderDto) {
    const userObjectId = new Types.ObjectId(userId);
    const reminder = new this.reminderModel({
      user_id: userObjectId,
      title: dto.title,
      date_time: new Date(dto.date_time),
    });
    await reminder.save();
    return reminder;
  }

  async getUserReminders(userId: string) {
    return this.reminderModel
      .find({ user_id: new Types.ObjectId(userId) })
      .sort({ sent: 1, date_time: 1 })
      .exec();
  }

  async getPendingReminders() {
    return this.reminderModel.find({
      sent: false,
      date_time: { $lte: new Date() },
    });
  }

  async markAsSent(reminderId: string) {
    return this.reminderModel.findByIdAndUpdate(
      reminderId,
      { sent: true },
      { new: true },
    );
  }

  async deleteReminder(userId: string, reminderId: string) {
    const reminder = await this.reminderModel.findOneAndDelete({
      _id: new Types.ObjectId(reminderId),
      user_id: new Types.ObjectId(userId),
    });

    if (!reminder) {
      throw new NotFoundException('Reminder not found or not authorized');
    }

    return { message: 'Reminder deleted successfully' };
  }
}
