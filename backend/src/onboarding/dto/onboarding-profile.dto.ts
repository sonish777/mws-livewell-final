import { ApiProperty } from '@nestjs/swagger';
import {
    IsString,
    IsOptional,
    IsEnum,
    IsBoolean,
    IsArray,
    IsNotEmpty,
    IsNumber,
    MinLength,
    IsIn
} from 'class-validator';

export class OnboardingProfileDto {
    @ApiProperty({ description: 'Full name', example: 'John Doe' })
    // @IsNotEmpty({ message: 'Name is required' })
    @IsString()
    @IsOptional()
    // @MinLength(1, { message: 'Name cannot be empty' })
    name: string;

    // Dietary - Optional but validate each value
    @ApiProperty({
        required: false,
        type: [String],
        enum: ['vegetarian', 'vegan', 'halal', 'gluten-free'],
        example: ['vegetarian']
    })
    @IsOptional()
    @IsArray()
    @IsIn(['vegetarian', 'vegan', 'halal', 'gluten-free'], {
        each: true,
        message: 'Each dietary preference must be one of: vegetarian, vegan, halal, gluten-free'
    })
    dietaryPreferences?: string[];

    @ApiProperty({ required: false, type: [String], example: ['peanuts', 'shellfish'] })
    @IsOptional()
    @IsArray()
    allergies?: string[];

    // Address - REQUIRED
    @ApiProperty({ description: 'Street address', example: '123 Main St' })
    @IsNotEmpty({ message: 'Address is required' })
    @IsString()
    @MinLength(1, { message: 'Address cannot be empty' })
    address_line1: string;

    @ApiProperty({ required: false, example: 'Apt 4B' })
    @IsOptional()
    @IsString()
    address_line2?: string;

    @ApiProperty({ description: 'City', example: 'Adelaide' })
    @IsNotEmpty({ message: 'City is required' })
    @IsString()
    @MinLength(1, { message: 'City cannot be empty' })
    city: string;

    @ApiProperty({ description: 'State/Province', example: 'South Australia' })
    @IsNotEmpty({ message: 'State is required' })
    @IsString()
    @MinLength(1, { message: 'State cannot be empty' })
    state: string;

    @ApiProperty({ description: 'Postal code', example: '5000' })
    @IsNotEmpty({ message: 'Postal code is required' })
    @IsString()
    @MinLength(1, { message: 'Postal code cannot be empty' })
    postal_code: string;

    @ApiProperty({ description: 'Country', example: 'Australia' })
    @IsNotEmpty({ message: 'Country is required' })
    @IsString()
    @MinLength(1, { message: 'Country cannot be empty' })
    country: string;

    // Social context - REQUIRED
    @ApiProperty({
        description: 'Living situation',
        enum: ['alone', 'with_partner', 'with_family', 'with_others'],
        example: 'with_family'
    })
    @IsNotEmpty({ message: 'Living situation is required' })
    @IsEnum(['alone', 'with_partner', 'with_family', 'with_others'])
    living_situation: string;

    @ApiProperty({ description: 'Do you have a caregiver?', example: false })
    @IsNotEmpty({ message: 'Caregiver status is required' })
    @IsBoolean()
    has_caregiver: boolean;

    @ApiProperty({ description: 'Emergency contact name', example: 'Jane Doe' })
    @IsNotEmpty({ message: 'Emergency contact name is required' })
    @IsString()
    @MinLength(1, { message: 'Emergency contact name cannot be empty' })
    emergency_contact_name: string;

    @ApiProperty({ description: 'Emergency contact phone', example: '+61412345678' })
    @IsOptional()
    // @IsNotEmpty({ message: 'Emergency contact phone is required' })
    @IsString()
    // @MinLength(1, { message: 'Emergency contact phone cannot be empty' })
    emergency_contact_phone: string;

    // @ApiProperty({
    //     description: 'Social support level',
    //     enum: ['none', 'low', 'moderate', 'high'],
    //     example: 'moderate'
    // })
    // @IsNotEmpty({ message: 'Social support level is required' })
    // @IsEnum(['none', 'low', 'moderate', 'high'])
    // social_support_level: string;

    // Health metrics - OPTIONAL
    @ApiProperty({ required: false, description: 'Height in cm', example: 170 })
    @IsOptional()
    @IsNumber()
    height?: number;

    @ApiProperty({ required: false, description: 'Weight in kg', example: 70 })
    @IsOptional()
    @IsNumber()
    weight?: number;

    @ApiProperty({
        required: false,
        enum: ['metric', 'imperial'],
        example: 'metric'
    })
    @IsOptional()
    @IsEnum(['metric', 'imperial'])
    measurement_system?: string;
}