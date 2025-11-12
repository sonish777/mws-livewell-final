import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { EventService } from './events.service';
import { Event } from './schemas/event.schema';
import { ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('events')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class EventController {
  constructor(private readonly eventService: EventService) {}

  @Post()
  async saveEvents(@Body() events: Partial<Event>[]) {
    await this.eventService.saveEvents(events);
    return { message: 'Events processed successfully' };
  }

  @Get('upcoming')
  @ApiQuery({
    name: 'lat',
    required: false,
    type: Number,
    description: 'User latitude',
  })
  @ApiQuery({
    name: 'lng',
    required: false,
    type: Number,
    description: 'User longitude',
  })
  @ApiQuery({
    name: 'radius',
    required: false,
    type: Number,
    description: 'Radius in km',
  })
  async getUpcomingEvents(
    @Req() req,
    @Query('lat') lat?: number,
    @Query('lng') lng?: number,
    @Query('radius') radius?: number,
  ): Promise<Event[]> {
    return this.eventService.getUpcomingEvents({
      lat,
      lng,
      radius,
      userId: req.user._id,
    });
  }
}
