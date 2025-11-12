import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: false, unique: true })
  uid: string;

  @Prop({ required: false })
  email: string;

  @Prop({ required: false }) // Make required
  name: string;

  @Prop({ default: 0 })
  frailtyScore: number;

  @Prop({ required: false, default: null })
  fcmToken: string;

  // Dietary preferences - REQUIRED for onboarding
  @Prop({ type: [String], enum: ['vegetarian', 'vegan', 'halal', 'gluten-free'], default: [] })
  dietaryPreferences: string[];

  @Prop({ type: [String], default: [] })
  allergies: string[];

  // Address fields - REQUIRED for onboarding
  @Prop({ required: false })
  address_line1: string;

  @Prop()
  address_line2: string; // Optional

  @Prop({ required: false })
  city: string;

  @Prop({ required: false })
  state: string;

  @Prop({ required: false })
  postal_code: string;

  @Prop({ required: false })
  country: string;

  @Prop({ type: Number })
  latitude?: number;

  @Prop({ type: Number })
  longitude?: number;

  // Social context - REQUIRED for onboarding
  @Prop({
    required: false,
    enum: ['alone', 'with_partner', 'with_family', 'with_others']
  })
  living_situation: string;

  @Prop({ type: Boolean, required: false })
  has_caregiver: boolean;

  @Prop({ required: false })
  emergency_contact_name: string;

  @Prop({ required: false })
  emergency_contact_phone: string;

  @Prop({
    required: false,
    enum: ['none', 'low', 'moderate', 'high']
  })
  social_support_level: string;

  // Health metrics - OPTIONAL
  @Prop({ type: Number })
  height: number; // in cm

  @Prop({ type: Number })
  weight: number; // in kg

  @Prop({ enum: ['metric', 'imperial'], default: 'metric' })
  measurement_system: string;

  // Onboarding tracking
  @Prop({
    type: String,
    enum: ['signup', 'profile_update', 'frailty_assessment', 'goal_selection', 'completed'],
    default: 'signup'
  })
  onboarding_stage: string;

  @Prop({ default: false })
  onboarding_completed: boolean;

  @Prop()
  onboarding_completed_at: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);