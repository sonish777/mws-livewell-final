// src/user-actions/schemas/user-action-completion.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserActionCompletionDocument = UserActionCompletion & Document;

@Schema({ timestamps: true })
export class UserActionCompletion {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  // Array of actions that were completed for this goal
  @Prop({ type: [Types.ObjectId], ref: 'UserAction', required: true })
  action_ids: Types.ObjectId[];

  @Prop({ required: true })
  completed_at: Date;
}

export const UserActionCompletionSchema =
  SchemaFactory.createForClass(UserActionCompletion);

UserActionCompletionSchema.index({ user_id: 1, completed_at: 1 });
