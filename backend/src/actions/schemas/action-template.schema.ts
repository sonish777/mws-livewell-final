import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { AvoidCategory } from 'src/common/enums/avoid-category.enum';

export type ActionTemplateDocument = ActionTemplate & Document;

@Schema({ timestamps: true })
export class ActionTemplate extends Document {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({
    required: true
  })
  category: string;

  @Prop()
  target_value: string;

  @Prop()
  target_unit: string;

  @Prop()
  frequency: string;

  @Prop({
    default: 'Beginner',
  })
  difficulty_level: string;

  @Prop({
    default: false,
  })
  is_bonus: boolean;

  @Prop({
    default: false,
  })
  is_custom: boolean;
}

export const ActionTemplateSchema =
  SchemaFactory.createForClass(ActionTemplate);
