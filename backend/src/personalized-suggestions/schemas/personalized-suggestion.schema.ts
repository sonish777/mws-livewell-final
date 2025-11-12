import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PersonalizedSuggestionDocument = PersonalizedSuggestion & Document;

export const PERSONALIZED_SUGGESTION_TYPES = [
  'create',
  'update',
  'encourage',
  'bonus',
] as const;

@Schema({ _id: false })
export class GoalSuggestion {
  @Prop({ type: Types.ObjectId, ref: 'ActionTemplate' })
  action_template_id?: string;

  @Prop()
  title?: string;

  @Prop()
  description?: string;

  @Prop()
  category?: string;

  @Prop()
  target_value?: string;

  @Prop()
  target_unit?: string;

  @Prop()
  frequency?: string;

  @Prop()
  difficulty_level?: string;

  @Prop()
  next_due_date?: Date;
}

@Schema({ timestamps: true })
export class PersonalizedSuggestion {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: string;

  @Prop({ required: true })
  text: string;

  @Prop({ enum: PERSONALIZED_SUGGESTION_TYPES, required: true })
  type: string;

  @Prop({ type: GoalSuggestion, required: false })
  goal?: GoalSuggestion;

  @Prop({ default: false })
  seen: boolean;

  @Prop({
    default: 'created',
    enum: ['created', 'accepted', 'rejected', 'snoozed'],
  })
  status: string;
}

export const PersonalizedSuggestionSchema = SchemaFactory.createForClass(
  PersonalizedSuggestion,
);

export const GoalSuggestionSchema =
  SchemaFactory.createForClass(GoalSuggestion);
