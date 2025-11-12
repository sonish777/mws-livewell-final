import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { AvoidCategory } from 'src/common/enums/avoid-category.enum';

export enum ResourceType {
  EXTERNAL_REDIRECT = 'EXTERNAL',
  INTERNAL_CONTENT = 'INTERNAL',
}

@Schema({ timestamps: true }) // `timestamps` automatically adds createdAt and updatedAt
export class Resource extends Document {
  @Prop({ type: String, enum: ResourceType, required: true })
  resourceType: ResourceType;

  @Prop({
    type: String,
    // 2. Use the enum to provide the list of valid string values to Mongoose
    enum: Object.values(AvoidCategory),
    default: AvoidCategory.UNKNOWN,
    index: true,
  })
  category: AvoidCategory;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  summary: string;

  @Prop() // Not required
  content: string;

  @Prop() // Not required, as some resources may not have an image
  imageUrl: string;

  @Prop({
    index: true,
    unique: true,
    sparse: true,
  })
  url: string;

  @Prop({ required: true })
  source: string;

  //   @Prop() // Not required
  //   contentHash: string;
}

export const ResourceSchema = SchemaFactory.createForClass(Resource);
