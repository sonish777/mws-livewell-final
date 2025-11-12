// src/actions/schemas/user-suggested-action.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserSuggestedActionDocument = UserSuggestedAction & Document;

@Schema({ timestamps: true })
export class UserSuggestedAction {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'ActionTemplate', required: true })
  action_template_id: Types.ObjectId;

  @Prop({ default: false })
  selected: boolean;

  @Prop({ default: Date.now })
  suggested_at: Date;

  @Prop()
  frailty_score: number;
}

export const UserSuggestedActionSchema =
  SchemaFactory.createForClass(UserSuggestedAction);
