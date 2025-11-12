// src/actions/actions.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ActionsService } from './actions.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { SelectSuggestionsDto } from './dto/select-suggestions.dto';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('actions')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class ActionsController {
  constructor(private readonly actionsService: ActionsService) {}

  // @Post('templates')
  // async createTemplates(@Body() templates: Partial<ActionTemplate>[]) {
  //   return this.actionsService.createTemplates(templates);
  // }

  // @Get('templates')
  // async getAllTemplates() {
  //   return this.actionsService.getAllTemplates();
  // }

  @Get('suggestions')
  async getPendingSuggestions(@Req() req) {
    return this.actionsService.getOrCreateSuggestions(req.user);
  }

  @Post('suggestions/select')
  async selectSuggestions(@Req() req, @Body() body: SelectSuggestionsDto) {
    const userId = req.user._id;

    if (
      !Array.isArray(body.suggestedActionIds) ||
      body.suggestedActionIds.length === 0
    ) {
      throw new BadRequestException(
        'suggestedActionIds must be a non-empty array',
      );
    }

    return this.actionsService.selectSuggestions(
      userId,
      body.suggestedActionIds,
    );
  }
}
