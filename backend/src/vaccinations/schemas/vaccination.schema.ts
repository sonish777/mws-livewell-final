// src/vaccinations/schemas/vaccination.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type VaccinationDocument = Vaccination & Document;

@Schema({ timestamps: true })
export class Vaccination {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user_id: Types.ObjectId;

    @Prop({ required: true })
    vaccine_name: string;

    @Prop({ required: true })
    date_received: Date;

    @Prop()
    next_due_date: Date;

    @Prop()
    notes: string;

    @Prop({
        enum: ['up_to_date', 'due_soon', 'overdue'],
        default: 'up_to_date'
    })
    status: string;

    @Prop()
    provider: string; // Doctor/clinic name

    @Prop()
    batch_number: string; // Optional lot number
}

export const VaccinationSchema = SchemaFactory.createForClass(Vaccination);

VaccinationSchema.index(
    { user_id: 1, vaccine_name: 1, date_received: 1 },
    { unique: true }
);