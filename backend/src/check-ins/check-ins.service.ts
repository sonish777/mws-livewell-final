// src/checkins/checkins.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Checkin, CheckinDocument } from './schemas/check-in.schema';
import { CreateCheckinDto } from './dto/create-check-in.dto';

@Injectable()
export class CheckinsService {
  constructor(
    @InjectModel(Checkin.name) private checkinModel: Model<CheckinDocument>,
  ) {}

  async upsertCheckin(userId: string, payload: CreateCheckinDto) {
    const today = new Date();
    const dateOnly = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );

    let checkin = await this.checkinModel.findOne({
      user_id: userId,
      date: dateOnly,
    });

    if (!checkin) {
      // First answer of the day → create new doc
      checkin = new this.checkinModel({
        user_id: new Types.ObjectId(userId),
        date: dateOnly,
        ...payload,
      });
      await checkin.save();
    } else {
      // Update existing doc with new answers
      Object.assign(checkin, payload);
      await checkin.save();
    }

    return checkin;
  }

  async getTodayCheckin(userId: string) {
    const today = new Date();
    const dateOnly = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    return this.checkinModel.findOne({ user_id: userId, date: dateOnly });
  }
}
