import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserEvent, UserEventDocument } from './schemas/user-event.schema';

@Injectable()
export class UserEventsService {
  constructor(
    @InjectModel(UserEvent.name)
    private readonly interestModel: Model<UserEventDocument>,
  ) {}

  async markInterest(userId: string, eventId: string, status = 'interested') {
    return this.interestModel.findOneAndUpdate(
      {
        user_id: new Types.ObjectId(userId),
        event_id: new Types.ObjectId(eventId),
      },
      { status },
      { upsert: true, new: true },
    );
  }

  async getUserInterests(userId: string) {
    return this.interestModel
      .find({ user_id: new Types.ObjectId(userId) })
      .exec();
  }

  async removeInterest(userId: string, eventId: string) {
    const res = await this.interestModel.deleteOne({
      user_id: new Types.ObjectId(userId),
      event_id: new Types.ObjectId(eventId),
    });

    if (res.deletedCount === 0)
      throw new NotFoundException('Interest not found');
    return true;
  }

  async findByUserAndEvent(userId: string, eventId: string) {
    return this.interestModel.findOne({
      user_id: new Types.ObjectId(userId),
      event_id: new Types.ObjectId(eventId),
    });
  }
}
