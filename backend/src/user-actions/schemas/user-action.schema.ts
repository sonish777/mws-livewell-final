// src/user-actions/schemas/user-action.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserActionDocument = UserAction & Document;

@Schema({ timestamps: true })
export class UserAction {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ActionTemplate', required: true })
  action_template_id: Types.ObjectId;

  @Prop({ enum: ['pending', 'done'], default: 'pending' })
  status: string;

  @Prop({ type: Number, default: 0 })
  progress: number;

  @Prop({ type: Number, default: 1 })
  total: number;

  @Prop()
  last_done_at: Date;

  @Prop()
  next_due_date: Date;

  @Prop({ default: Date.now })
  selected_at: Date;

  @Prop()
  frequency: string;

  @Prop({ type: Number, default: 0 })
  completion_count: number;
}

export const UserActionSchema = SchemaFactory.createForClass(UserAction);
