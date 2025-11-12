import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventService } from 'src/events/events.service';
import { ResourcesService } from 'src/resources/resources.service';
import { allSiteConfigs, eventSiteConfigs } from './scraper-sites.config';
import { ScraperService } from './scraper.service';
// import { ResourceService } from './database/resource.service'; // You would inject your DB service here

@Injectable()
export class ScraperCronService {
  private readonly logger = new Logger(ScraperCronService.name);

  constructor(
    private readonly scraperService: ScraperService,
    private readonly resourcesService: ResourcesService,
    private readonly eventsService: EventService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM) // Or EVERY_MINUTE for testing
  async handleResourcesScrapingJob() {
    this.logger.log('Starting daily scraping job for all configured sources.');
    const isScrapingEnabled = process.env.SCRAPING_ENABLED || 'false';

    if (isScrapingEnabled === 'false') {
      this.logger.log('Scheduled scraping is disabled. Skipping job.');
      return;
    }

    for (const config of allSiteConfigs) {
      const resources = await this.scraperService.executeScrape(config);

      if (resources.length > 0) {
        this.logger.log(
          `Successfully scraped ${resources.length} resources from ${config.sourceName}`,
        );
        console.log(JSON.stringify(resources, null, 2));

        for (const resource of resources) {
          try {
            const existingResource = await this.resourcesService.findByUrl(
              resource.url,
            );

            if (!existingResource) {
              this.logger.log(
                `New external resource found: "${resource.title}". Saving...`,
              );
              await this.resourcesService.createExternalResource(resource);
            }
          } catch (error) {
            this.logger.error(
              `Failed to process resource: ${resource.title}`,
              error.stack,
            );
          }
        }
      }
    }
  }

  @Cron(CronExpression.EVERY_MINUTE) // adjust schedule as needed
  async handleEventScrapingJob() {
    this.logger.log('Starting scheduled event scraping job.');
    const isScrapingEnabled = process.env.SCRAPING_ENABLED || 'false';

    if (isScrapingEnabled === 'false') {
      this.logger.log('Scheduled scraping is disabled. Skipping job.');
      return;
    }

    for (const config of eventSiteConfigs) {
      try {
        const events = await this.scraperService.executeScrape(config);

        if (events.length > 0) {
          this.logger.log(
            `Scraped ${events.length} events from ${config.sourceName}`,
          );

          for (const event of events) {
            try {
              const existingEvent = await this.eventsService.findByUrl(
                event.url,
              );

              if (!existingEvent) {
                this.logger.log(`Saving new event: "${event.title}"`);
                await this.eventsService.createEvent(event);
              } else {
                this.logger.log(`Skipping duplicate event: "${event.title}"`);
              }
            } catch (err) {
              this.logger.error(
                `Error saving event "${event.title}": ${err.message}`,
                err.stack,
              );
            }
          }
        }
      } catch (err) {
        this.logger.error(
          `Failed scraping for config ${config.sourceName}: ${err.message}`,
          err.stack,
        );
      }
    }
  }
}
