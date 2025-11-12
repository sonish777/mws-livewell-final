import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CheckinDocument = Checkin & Document;

@Schema({ timestamps: true })
export class Checkin {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  // Daily check-in date (unique per user per day)
  @Prop({ required: true })
  date: Date;

  // Individual tracked items
  @Prop({ enum: ['happy', 'neutral', 'sad'], required: false })
  mood?: string;

  @Prop({ type: Boolean, default: false })
  hydration: boolean; // true = drank 6-8 glasses

  @Prop({ type: Boolean, default: false })
  activity: boolean; // true = walked or stretched

  @Prop({ min: 1, max: 5 })
  sleep_quality?: number; // 1–5 stars
}

export const CheckinSchema = SchemaFactory.createForClass(Checkin);

CheckinSchema.index({ user_id: 1, date: 1 }, { unique: true });
