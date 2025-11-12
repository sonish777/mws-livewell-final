import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ChatDocument = Chat & Document;

@Schema({ timestamps: true })
export class Chat {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  userMessage: string;

  @Prop({ required: true })
  aiMessage: string;

  @Prop({ type: Object, default: null })
  aiPayload?: Record<string, any>; // optional for action/reminder
}

export const ChatSchema = SchemaFactory.createForClass(Chat);
