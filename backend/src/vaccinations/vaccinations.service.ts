// src/vaccinations/vaccinations.service.ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Vaccination, VaccinationDocument } from './schemas/vaccination.schema';
import { CreateVaccinationDto } from './dto/create-vaccination.dto';
import { UpdateVaccinationDto } from './dto/update-vaccination.dto';

@Injectable()
export class VaccinationsService {
    constructor(
        @InjectModel(Vaccination.name)
        private vaccinationModel: Model<VaccinationDocument>,
    ) { }

    async create(userId: string, dto: CreateVaccinationDto) {
        const userObjectId = new Types.ObjectId(userId);
        const dateReceived = new Date(dto.date_received);

        // ✅ Step 1: Check for duplicates before saving
        const existing = await this.vaccinationModel.findOne({
            user_id: userObjectId,
            vaccine_name: dto.vaccine_name,
            date_received: dateReceived,
        });

        if (existing) {
            throw new BadRequestException(
                `A vaccination record for "${dto.vaccine_name}" on ${dateReceived.toDateString()} already exists for this user.`
            );
        }

        const vaccination = new this.vaccinationModel({
            user_id: new Types.ObjectId(userId),
            vaccine_name: dto.vaccine_name,
            date_received: new Date(dto.date_received),
            next_due_date: dto.next_due_date ? new Date(dto.next_due_date) : undefined,
            notes: dto.notes,
            provider: dto.provider,
            batch_number: dto.batch_number,
            status: this.calculateStatus(dto.next_due_date),
        });

        await vaccination.save();
        return vaccination;
    }

    async findAll(userId: string) {
        const vaccinations = await this.vaccinationModel
            .find({ user_id: new Types.ObjectId(userId) })
            .sort({ date_received: -1 })
            .lean();

        // Update statuses based on current date
        return vaccinations.map(v => ({
            ...v,
            status: this.calculateStatus(v.next_due_date?.toISOString()),
        }));
    }

    async findOne(id: string, userId: string) {
        const vaccination = await this.vaccinationModel
            .findOne({
                _id: new Types.ObjectId(id),
                user_id: new Types.ObjectId(userId),
            })
            .lean();

        if (!vaccination) {
            throw new NotFoundException('Vaccination record not found');
        }

        return {
            ...vaccination,
            status: this.calculateStatus(vaccination.next_due_date?.toISOString()),
        };
    }

    async update(id: string, userId: string, dto: UpdateVaccinationDto) {
        const vaccination = await this.vaccinationModel.findOne({
            _id: new Types.ObjectId(id),
            user_id: new Types.ObjectId(userId),
        });

        if (!vaccination) {
            throw new NotFoundException('Vaccination record not found');
        }

        if (dto.vaccine_name) vaccination.vaccine_name = dto.vaccine_name;
        if (dto.date_received) vaccination.date_received = new Date(dto.date_received);
        if (dto.next_due_date) vaccination.next_due_date = new Date(dto.next_due_date);
        if (dto.notes !== undefined) vaccination.notes = dto.notes;
        if (dto.provider !== undefined) vaccination.provider = dto.provider;
        if (dto.batch_number !== undefined) vaccination.batch_number = dto.batch_number;

        // Recalculate status
        vaccination.status = this.calculateStatus(vaccination.next_due_date?.toISOString());

        await vaccination.save();
        return vaccination;
    }

    async delete(id: string, userId: string) {
        const result = await this.vaccinationModel.deleteOne({
            _id: new Types.ObjectId(id),
            user_id: new Types.ObjectId(userId),
        });

        if (result.deletedCount === 0) {
            throw new NotFoundException('Vaccination record not found');
        }

        return { message: 'Vaccination record deleted successfully' };
    }

    async getDueSoon(userId: string) {
        const vaccinations = await this.findAll(userId);

        return vaccinations.filter(v =>
            v.status === 'due_soon' || v.status === 'overdue'
        );
    }

    async getStats(userId: string) {
        const vaccinations = await this.findAll(userId);

        const upToDate = vaccinations.filter(v => v.status === 'up_to_date').length;
        const dueSoon = vaccinations.filter(v => v.status === 'due_soon').length;
        const overdue = vaccinations.filter(v => v.status === 'overdue').length;

        return {
            total: vaccinations.length,
            up_to_date: upToDate,
            due_soon: dueSoon,
            overdue: overdue,
        };
    }

    private calculateStatus(nextDueDate?: string): string {
        if (!nextDueDate) return 'up_to_date';

        const dueDate = new Date(nextDueDate);
        const today = new Date();
        const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return 'overdue';
        if (diffDays <= 30) return 'due_soon';
        return 'up_to_date';
    }

    // Get common vaccine recommendations for elderly
    async getRecommendedVaccines(userId: string) {
        const recommendedVaccinations = [
            {
                name: 'Influenza (Flu)',
                frequency: 'Annually',
                description: 'Protects against seasonal flu',
                recommended_age: '65+',
                icon: '💉',
            },
            {
                name: 'COVID-19',
                frequency: 'As recommended',
                description: 'Protection against COVID-19',
                recommended_age: 'All adults',
                icon: '🦠',
            },
            {
                name: 'Pneumococcal',
                frequency: 'Once or twice (depending on type)',
                description: 'Protects against pneumonia, meningitis, and bloodstream infections',
                recommended_age: '65+',
                icon: '🫁',
            },
            {
                name: 'Shingles (Herpes Zoster)',
                frequency: 'Two doses',
                description: 'Prevents shingles and post-herpetic neuralgia',
                recommended_age: '50+',
                icon: '🔥',
            },
            {
                name: 'Tetanus, Diphtheria, Pertussis (Tdap)',
                frequency: 'Every 10 years',
                description: 'Protects against tetanus, diphtheria, and whooping cough',
                recommended_age: 'All adults',
                icon: '💪',
            },
            {
                name: 'Hepatitis B',
                frequency: 'Three doses',
                description: 'Protects against hepatitis B infection',
                recommended_age: 'High-risk individuals',
                icon: '🩸',
            },
        ];
        const userVaccines = await this.vaccinationModel.find({ user_id: new Types.ObjectId(userId) }).lean();
        // 3. Compare
        const now = new Date();

        const missingOrDueVaccines = recommendedVaccinations.filter(rec => {
            const userVaccine = userVaccines.find(
                (v) => {
                    console.log(v.vaccine_name.toLowerCase(), rec.name.toLowerCase())
                    return v.vaccine_name.toLowerCase() === rec.name.toLowerCase()
                }
            );

            if (!userVaccine) return true; // Never taken → show as recommended

            if (userVaccine.next_due_date && new Date(userVaccine.next_due_date) <= now) {
                return true; // Due or overdue → show again
            }

            return false; // Up-to-date → don’t show
        });

        return missingOrDueVaccines;
    }

}