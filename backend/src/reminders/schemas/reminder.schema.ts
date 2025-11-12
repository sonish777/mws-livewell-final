// src/reminders/reminder.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ReminderDocument = Reminder & Document;

@Schema({ timestamps: true })
export class Reminder {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  date_time: Date; // Scheduled date and time

  @Prop({ default: false })
  sent: boolean; // Whether the reminder notification has been sent
}

export const ReminderSchema = SchemaFactory.createForClass(Reminder);
