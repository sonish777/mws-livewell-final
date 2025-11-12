import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type EventDocument = Event & Document;

@Schema({ timestamps: true })
export class Event {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true, unique: true })
  url: string;

  @Prop()
  source: string;

  @Prop()
  date: string;

  @Prop()
  location: string;

  @Prop()
  summary: string;

  @Prop({ type: [Number] }) // [longitude, latitude]
  coordinates: number[];
}

export const EventSchema = SchemaFactory.createForClass(Event);
EventSchema.index({ coordinates: '2dsphere' });
