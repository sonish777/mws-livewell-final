// backend/src/frailty/schemas/frailty-assessment-form.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  FrailtyAssessmentField,
  FrailtyAssessmentFieldSchema,
} from './frailty-assessment-field.schema';

export type FrailtyAssessmentFormDocument = FrailtyAssessmentForm & Document;

@Schema({ timestamps: true })
export class FrailtyAssessmentForm {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ default: 1 })
  version: number;

  @Prop({ type: [FrailtyAssessmentFieldSchema], default: [] })
  fields: FrailtyAssessmentField[];

  @Prop({ default: true }) // <-- new flag
  isActive: boolean;
}

export const FrailtyAssessmentFormSchema = SchemaFactory.createForClass(
  FrailtyAssessmentForm,
);
