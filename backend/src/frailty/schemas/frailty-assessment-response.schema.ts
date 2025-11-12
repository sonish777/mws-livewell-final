// backend/src/frailty/schemas/frailty-assessment-response.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { FrailtyAssessmentForm } from './frailty-assessment-form.schema';
import { User } from 'src/users/user.schema';

export type FrailtyAssessmentResponseDocument = FrailtyAssessmentResponse &
  Document;

@Schema({ timestamps: true })
export class FrailtyAssessmentResponse {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: User | Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'FrailtyAssessmentForm', required: true })
  form: FrailtyAssessmentForm | Types.ObjectId;

  @Prop({ type: Object, required: true })
  responses: Record<string, any>; // fieldId -> value

  @Prop()
  score?: number;

  @Prop()
  category?: string;
}

export const FrailtyAssessmentResponseSchema = SchemaFactory.createForClass(
  FrailtyAssessmentResponse,
);
