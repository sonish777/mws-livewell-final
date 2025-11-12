// src/users/dto/update-profile.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsBoolean, IsArray, IsNumber } from 'class-validator';

export class UpdateProfileDto {
    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({ required: false, type: [String] })
    @IsOptional()
    @IsArray()
    dietaryPreferences?: string[];

    @ApiProperty({ required: false, type: [String] })
    @IsOptional()
    @IsArray()
    allergies?: string[];

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    address_line1?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    address_line2?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    city?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    state?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    postal_code?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    country?: string;

    @ApiProperty({ required: false, enum: ['alone', 'with_partner', 'with_family', 'with_others'] })
    @IsOptional()
    @IsEnum(['alone', 'with_partner', 'with_family', 'with_others'])
    living_situation?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsBoolean()
    has_caregiver?: boolean;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    emergency_contact_name?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    emergency_contact_phone?: string;

    @ApiProperty({ required: false, enum: ['none', 'low', 'moderate', 'high'] })
    @IsOptional()
    @IsEnum(['none', 'low', 'moderate', 'high'])
    social_support_level?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsNumber()
    height?: number;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsNumber()
    weight?: number;

    @ApiProperty({ required: false, enum: ['metric', 'imperial'] })
    @IsOptional()
    @IsEnum(['metric', 'imperial'])
    measurement_system?: string;
}