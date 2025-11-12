import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type NotificationLogDocument = NotificationLog & Document;

@Schema({ timestamps: true })
export class NotificationLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ required: true })
  type: string; // e.g., 'inactive', 'pending_goal'

  @Prop({ type: Types.ObjectId, ref: 'UserAction', required: false })
  action_id?: Types.ObjectId;

  @Prop()
  sentAt: Date;
}

export const NotificationLogSchema =
  SchemaFactory.createForClass(NotificationLog);
