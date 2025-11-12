import { Module } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { ScraperCronService } from './scraper-cron.service';
import { ResourcesModule } from 'src/resources/resources.module';
import { EventsModule } from 'src/events/events.module';

@Module({
  imports: [ResourcesModule, EventsModule],
  providers: [ScraperService, ScraperCronService],
})
export class ScraperModule {}
