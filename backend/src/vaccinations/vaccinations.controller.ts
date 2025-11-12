// src/vaccinations/vaccinations.controller.ts
import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Req,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';
import { VaccinationsService } from './vaccinations.service';
import { CreateVaccinationDto } from './dto/create-vaccination.dto';
import { UpdateVaccinationDto } from './dto/update-vaccination.dto';

@ApiTags('vaccinations')
@ApiBearerAuth()
@Controller('vaccinations')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
export class VaccinationsController {
    constructor(private readonly vaccinationsService: VaccinationsService) { }

    @Post()
    @ApiOperation({ summary: 'Add a vaccination record' })
    async create(@Req() req, @Body() dto: CreateVaccinationDto) {
        return this.vaccinationsService.create(req.user.id, dto);
    }

    @Get()
    @ApiOperation({ summary: 'Get all vaccination records' })
    async findAll(@Req() req) {
        return this.vaccinationsService.findAll(req.user.id);
    }

    @Get('due-soon')
    @ApiOperation({ summary: 'Get vaccinations due soon or overdue' })
    async getDueSoon(@Req() req) {
        return this.vaccinationsService.getDueSoon(req.user.id);
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get vaccination statistics' })
    async getStats(@Req() req) {
        return this.vaccinationsService.getStats(req.user.id);
    }

    @Get('recommended')
    @ApiOperation({ summary: 'Get recommended vaccines for elderly' })
    async getRecommended(@Req() req) {
        return this.vaccinationsService.getRecommendedVaccines(req.user.id);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a specific vaccination record' })
    async findOne(@Req() req, @Param('id') id: string) {
        return this.vaccinationsService.findOne(id, req.user.id);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update a vaccination record' })
    async update(
        @Req() req,
        @Param('id') id: string,
        @Body() dto: UpdateVaccinationDto,
    ) {
        return this.vaccinationsService.update(id, req.user.id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a vaccination record' })
    async delete(@Req() req, @Param('id') id: string) {
        return this.vaccinationsService.delete(id, req.user.id);
    }
}