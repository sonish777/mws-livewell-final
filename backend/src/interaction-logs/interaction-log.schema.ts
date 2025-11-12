import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Schema as MongooseSchema } from 'mongoose';

export type InteractionLogDocument = InteractionLog & Document;

@Schema({ timestamps: true })
export class InteractionLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: string;

  @Prop({ required: true })
  type: string;

  @Prop({ type: Types.ObjectId })
  ref_id?: string;

  @Prop()
  ref_name?: string;

  // Fix here: explicitly set type as Map
  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  metadata?: Record<string, any>;
}

export const InteractionLogSchema =
  SchemaFactory.createForClass(InteractionLog);
