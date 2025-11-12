import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserEventDocument = UserEvent & Document;

@Schema({ timestamps: true })
export class UserEvent {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Event', required: true })
  event_id: Types.ObjectId;

  @Prop({
    default: 'interested',
    enum: ['interested', 'going', 'not_interested'],
  })
  status: string;
}

export const UserEventSchema = SchemaFactory.createForClass(UserEvent);
UserEventSchema.index({ user_id: 1, event_id: 1 }, { unique: true });
