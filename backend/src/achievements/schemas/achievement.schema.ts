// src/achievements/schemas/achievement.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AchievementDocument = Achievement & Document;

export const ACHIEVEMENT_TYPES = [
  'milestone', // First Step, Goal Getter
  'streak', // 7-Day Streak, Perfect Week
  'ai_suggestion', // AI Suggestion achievements
  'bonus', // Special one-time bonuses
] as const;

export const ACHIEVEMENT_CATEGORIES = [
  'getting_started',
  'consistency',
  'growth',
  'engagement',
] as const;

@Schema({ timestamps: true })
export class Achievement {
  @Prop({ required: true, unique: true })
  key: string; // e.g., 'first_step', 'streak_7', 'ai_suggestion_accepted'

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ enum: ACHIEVEMENT_TYPES, required: true })
  type: string;

  @Prop({ enum: ACHIEVEMENT_CATEGORIES, required: true })
  category: string;

  @Prop({ required: true })
  icon: string; // emoji or icon name

  @Prop({ required: true, default: 10 })
  points: number; // reward points for gamification

  @Prop({ type: Object })
  criteria: {
    // For streak achievements
    streakDays?: number;

    // For milestone achievements
    goalCompletions?: number;

    // For AI suggestion achievements
    suggestionType?: 'create' | 'update' | 'encourage' | 'bonus';
    suggestionsAccepted?: number;

    // For bonus achievements
    perfectDays?: number; // days with all goals completed
  };

  @Prop({ default: true })
  is_active: boolean;

  @Prop({ default: false })
  is_hidden: boolean; // Hidden achievements for surprises
}

export const AchievementSchema = SchemaFactory.createForClass(Achievement);
