import {
  Controller,
  Get,
  Body,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PersonalizedSuggestionsService } from './personalized-suggestions.service';
import { UpdateSuggestionStatusDto } from './dto/update-status.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@ApiTags('personalized-suggestions')
@Controller('personalized-suggestions')
@ApiBearerAuth()
@UseGuards(AuthGuard, OnboardingCompleteGuard)
export class PersonalizedSuggestionsController {
  constructor(private readonly service: PersonalizedSuggestionsService) {}

  @Get('')
  @ApiOperation({ summary: 'Get all personalized suggestions for the user' })
  async findByUser(@Req() req) {
    return this.service.findByUser(req.user._id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update suggestion status (accept/reject/snooze)' })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSuggestionStatusDto,
  ) {
    return this.service.updateStatus(id, dto);
  }

  @Patch(':id/seen')
  @ApiOperation({ summary: 'Mark a suggestion as seen' })
  async markSeen(@Param('id') id: string) {
    return this.service.markSeen(id);
  }
}
