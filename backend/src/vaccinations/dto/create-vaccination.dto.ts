// src/vaccinations/dto/create-vaccination.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsOptional, IsEnum } from 'class-validator';

export class CreateVaccinationDto {
    @ApiProperty({ example: 'Influenza (Flu Shot)' })
    @IsString()
    vaccine_name: string;

    @ApiProperty({ example: '2025-10-15' })
    @IsDateString()
    date_received: string;

    @ApiProperty({ required: false, example: '2026-10-15' })
    @IsOptional()
    @IsDateString()
    next_due_date?: string;

    @ApiProperty({ required: false, example: 'No side effects observed' })
    @IsOptional()
    @IsString()
    notes?: string;

    @ApiProperty({ required: false, example: 'Dr. Smith, Adelaide Clinic' })
    @IsOptional()
    @IsString()
    provider?: string;

    @ApiProperty({ required: false, example: 'LOT123456' })
    @IsOptional()
    @IsString()
    batch_number?: string;
}