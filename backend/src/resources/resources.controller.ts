import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ResourcesService } from './resources.service';
import { Resource } from './schemas/resource.schema';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { FindResourcesQueryDto } from './dto/find-resources-query.dto';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('resources')
@ApiBearerAuth()
@UseGuards(AuthGuard, OnboardingCompleteGuard)
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get()
  async findAll(
    @Query() { category }: FindResourcesQueryDto,
  ): Promise<Resource[]> {
    return this.resourcesService.findAll(category);
  }
}
