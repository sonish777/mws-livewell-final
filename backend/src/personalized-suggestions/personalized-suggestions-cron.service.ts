// src/cron/ai-suggestions.cron.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PersonalizedSuggestionsService } from './personalized-suggestions.service';

@Injectable()
export class PersonalizedSuggestionsCronService {
  private readonly logger = new Logger(PersonalizedSuggestionsCronService.name);

  constructor(
    private readonly personalizedSuggestionsService: PersonalizedSuggestionsService,
  ) {}

  /** Cron runs every 6 hours */
  @Cron('* * * * *')
  async handleAISuggestionsCron() {
    this.logger.log('Running AI suggestions cron...');
    await this.personalizedSuggestionsService.createPersonalizedSuggestions();
  }
}
