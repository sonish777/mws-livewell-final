// src/user-actions/schemas/user-action-log.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserActionLogDocument = UserActionLog & Document;

@Schema({ timestamps: true })
export class UserActionLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'UserAction', required: true })
  user_action_id: Types.ObjectId;

  @Prop({ type: Number, default: 1 })
  increment: number;

  @Prop({ default: Date.now })
  timestamp: Date;
}

export const UserActionLogSchema = SchemaFactory.createForClass(UserActionLog);
