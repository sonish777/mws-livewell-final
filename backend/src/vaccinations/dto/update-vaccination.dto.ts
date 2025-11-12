// src/vaccinations/dto/update-vaccination.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsDateString, IsOptional, IsEnum } from 'class-validator';

export class UpdateVaccinationDto {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    vaccine_name?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsDateString()
    date_received?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsDateString()
    next_due_date?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    notes?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    provider?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    batch_number?: string;

    @ApiProperty({
        required: false,
        enum: ['up_to_date', 'due_soon', 'overdue']
    })
    @IsOptional()
    @IsEnum(['up_to_date', 'due_soon', 'overdue'])
    status?: string;
}