// src/achievements/schemas/user-achievement.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserAchievementDocument = UserAchievement & Document;

/**
 * Tracks which achievements each user has earned
 * This is the junction/pivot table between Users and Achievements
 */
@Schema({ timestamps: true })
export class UserAchievement {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Achievement', required: true })
  achievement_id: Types.ObjectId;

  @Prop({ required: true, default: () => new Date() })
  earned_at: Date;

  @Prop({ default: false })
  seen: boolean; // Track if user has seen the achievement notification in the UI

  // Optional: Link to the specific action that triggered this achievement
  @Prop({ type: Types.ObjectId, ref: 'UserAction', required: false })
  related_action_id?: Types.ObjectId;

  // Optional: Link to the AI suggestion that triggered this achievement
  @Prop({
    type: Types.ObjectId,
    ref: 'PersonalizedSuggestion',
    required: false,
  })
  related_suggestion_id?: Types.ObjectId;

  // Store additional context about when/how it was earned
  @Prop({ type: Object, required: false })
  metadata?: {
    // For streak achievements
    streakCount?: number;

    // For milestone achievements
    goalCount?: number;

    // For AI suggestion achievements
    suggestionType?: string;
    acceptanceCount?: number;

    // Any other custom data
    [key: string]: any;
  };
}

export const UserAchievementSchema =
  SchemaFactory.createForClass(UserAchievement);

// ===== INDEXES =====
// Prevent duplicate achievements for the same user
UserAchievementSchema.index(
  { user_id: 1, achievement_id: 1 },
  { unique: true },
);

// Fast lookup of user's achievements, sorted by when earned
UserAchievementSchema.index({ user_id: 1, earned_at: -1 });

// Fast lookup of unseen achievements
UserAchievementSchema.index({ user_id: 1, seen: 1 });

// Optional: For querying by related action
UserAchievementSchema.index({ related_action_id: 1 });

// Optional: For querying by related suggestion
UserAchievementSchema.index({ related_suggestion_id: 1 });
