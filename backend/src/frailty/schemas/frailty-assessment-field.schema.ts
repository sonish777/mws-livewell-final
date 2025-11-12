// backend/src/frailty/schemas/frailty-assessment-field.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export type FrailtyAssessmentFieldDocument = FrailtyAssessmentField & Document;

@Schema()
export class FrailtyAssessmentField {
  _id: Types.ObjectId;

  @Prop({ required: true })
  label: string;

  @Prop({ required: true })
  type: string; // 'number', 'string', 'select', 'multi-select'

  @Prop([String])
  options?: string[]; // for select/multi-select fields

  @Prop({ default: true })
  required: boolean;

  @Prop({ required: true })
  order: number;

  @Prop({ type: Object })
  scoreMapping?: Record<string, any>;
}

export const FrailtyAssessmentFieldSchema = SchemaFactory.createForClass(
  FrailtyAssessmentField,
);
