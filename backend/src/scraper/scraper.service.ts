import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { URL } from 'url';
import { EventScraperConfig, ScraperConfig } from './scraper-sites.config';

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  /**
   * Main entry point for the scraper. It reads the config and starts the process.
   * @param config The configuration object for the target site.
   * @returns A promise that resolves to an array of scraped resources.
   */
  async executeScrape(
    config: ScraperConfig | EventScraperConfig,
  ): Promise<any[]> {
    this.logger.log(`Executing scrape for source: ${config.sourceName}`);

    // --- NEW DECISION POINT: Route based on data type ---
    if (config.dataType === 'event') {
      // Use the new, advanced event scraping workflow
      return this.processEventHubPage(config as EventScraperConfig);
    } else {
      // Use the existing, reliable resource scraping workflow
      if (config.type === 'hub') {
        return this.processHubPage(config);
      }
    }
    return [];
  }

  private async processEventHubPage(
    config: EventScraperConfig,
  ): Promise<any[]> {
    try {
      const { data } = await axios.get(config.url);
      const $ = cheerio.load(data);

      // Check if we should scrape individual pages or extract from hub
      if (config.scrapeIndividualPages) {
        this.logger.log(
          `[${config.sourceName}] Finding event URLs from hub page...`,
        );
        const eventUrls = this.extractUrlsFromHub($, config);

        this.logger.log(
          `[${config.sourceName}] Scraping ${eventUrls.length} individual event pages...`,
        );

        const results = await Promise.allSettled(
          eventUrls.map((url) => this.scrapeEventDetailPage(url, config)),
        );

        return results
          .filter((r) => r.status === 'fulfilled' && r.value)
          .map((r) => (r as PromiseFulfilledResult<any>).value);
      } else {
        // Extract all event data directly from the hub page
        this.logger.log(
          `[${config.sourceName}] Extracting events directly from hub page...`,
        );
        return this.extractEventsFromHub($, config);
      }
    } catch (error) {
      this.logger.error(
        `[${config.sourceName}] Failed to scrape event hub page ${config.url}`,
        error.message,
      );
      return [];
    }
  }

  private extractEventsFromHub(
    $: cheerio.CheerioAPI,
    config: EventScraperConfig,
  ): any[] {
    const events: any[] = [];
    const itemSelector =
      config.selectors.itemContainerSelector ||
      config.selectors.itemLinkSelector;

    $(itemSelector).each((_, element) => {
      const tile = $(element);
      const title = tile.find(config.selectors.titleSelector).text().trim();

      // Get the link - it might be on the container itself or inside it
      let relativeUrl = tile.attr('href');
      if (!relativeUrl && config.selectors.itemLinkSelector) {
        relativeUrl = tile.find(config.selectors.itemLinkSelector).attr('href');
      }

      if (title && relativeUrl) {
        const url = relativeUrl.startsWith('http')
          ? relativeUrl
          : new URL(relativeUrl, config.url).href;

        let eventData = {
          title,
          url,
          source: config.sourceName,
          date: '',
          location: '',
          summary: '',
        };

        // Check if there's a custom parser for this site
        if (config.customParser) {
          const customData = config.customParser(tile, config);
          eventData = { ...eventData, ...customData };
        } else {
          // Default event parsing from selectors
          const date = tile.find(config.selectors.dateSelector).text().trim();
          const location = tile
            .find(config.selectors.locationSelector)
            .text()
            .trim();
          const summary = tile
            .find(config.selectors.summarySelector)
            .text()
            .trim();

          eventData.date = date;
          eventData.location = location;
          eventData.summary = summary;
        }

        events.push(eventData);
      }
    });

    this.logger.log(`Extracted ${events.length} events directly from hub.`);
    return events;
  }

  /**
   * --- FINAL VERSION OF THE DETAIL PAGE SCRAPER ---
   * It now passes the full Cheerio object ($) to the helper function,
   * preserving the HTML structure needed for accurate parsing.
   */
  private async scrapeEventDetailPage(
    url: string,
    config: EventScraperConfig,
  ): Promise<any | null> {
    const selectorSet = config.detailPageSelectors.find((set) =>
      url.includes(set.domainContains),
    );

    if (!selectorSet) {
      this.logger.warn(
        `[${config.sourceName}] No matching detail page selectors for URL: ${url}`,
      );
      return null;
    }

    this.logger.log(
      `Scraping: ${url} (using method: ${selectorSet.scrapeMethod})`,
    );
    try {
      const { data } = await axios.get(url, { timeout: 15000 });
      const $ = cheerio.load(data); // The CheerioAPI object

      if (selectorSet.scrapeMethod === 'json-ld') {
        let eventData: any = null;

        // --- THE KEY FIX ---
        // Iterate over ALL matching script tags.
        $('script[type="application/ld+json"]').each((index, element) => {
          const scriptContent = $(element).html();
          if (scriptContent) {
            try {
              const jsonData = JSON.parse(scriptContent);

              // Check if this JSON object is the Event we're looking for.
              // We check for 'startDate' as a reliable indicator of an event object.
              if (jsonData && jsonData.startDate && jsonData['@type']) {
                eventData = jsonData;
                return false; // This breaks the .each() loop once we find our data.
              }
            } catch (e) {
              this.logger.warn(
                `Failed to parse a JSON-LD block on ${url}: ${e.message}`,
              );
            }
          }
        });

        if (!eventData) {
          this.logger.warn(
            `Could not find a valid Event JSON-LD block on ${url}`,
          );
          return null;
        }

        // Now that we have the correct eventData object, extract the details.
        const locationName = eventData.location?.name || '';
        const streetAddress = eventData.location?.address?.streetAddress || '';
        console.log(
          '🚀 ~ ScraperService ~ scrapeEventDetailPage ~ eventData:',
          eventData,
        );

        return {
          title: eventData.name,
          url,
          source: config.sourceName,
          date: new Date(eventData.startDate).toUTCString(),
          location: [locationName, streetAddress].filter(Boolean).join(', '),
          summary: (eventData.description || '').substring(0, 500) + '...',
        };
      } else {
        const title = $(selectorSet.titleSelector).first().text().trim();
        const date = $(selectorSet.dateSelector).first().text().trim();

        if (!title) {
          this.logger.warn(`Could not find title on page: ${url}`);
          return null;
        }

        const $contentContainer = $(selectorSet.summarySelector).first();

        // Pass the root Cheerio object and the container object to the helper
        const { summary, location } = this._parseMarketoContent(
          $,
          $contentContainer,
        );

        return {
          title,
          url,
          source: config.sourceName,
          date,
          location,
          summary,
        };
      }
    } catch (error) {
      this.logger.error(
        `[${config.sourceName}] Failed to scrape event detail page ${url}`,
        error.message,
      );
      return null;
    }
  }

  /**
   * --- THE CORRECTED PARSING HELPER ---
   * This function now operates on the Cheerio object, not raw text.
   * It uses specific selectors to reliably separate the summary from the location.
   *
   * @param $ The root Cheerio object for finding elements.
   * @param $container The Cheerio object for the '#section-2-left' div.
   * @returns An object with separated summary and location strings.
   */
  private _parseMarketoContent(
    $: cheerio.CheerioAPI,
    $container,
  ): { summary: string; location: string } {
    if (!$container || !$container.length) {
      return { summary: '', location: '' };
    }

    // Find all <span> elements inside the container
    const spans = $container.find('span');
    const lines: string[] = [];

    spans.each((_, el) => {
      const text = $(el).text().trim();
      if (text) lines.push(text);
    });

    if (!lines.length) {
      return { summary: '', location: '' };
    }

    // Heuristic: last 3–5 lines are the location
    // Adjust based on your examples (here we take last 4)
    const locationLines = lines.slice(-4);
    const summaryLines = lines.slice(0, lines.length - locationLines.length);

    const summaryText = summaryLines.join(' ').replace(/\s\s+/g, ' ');
    const locationText = locationLines.join(', ');

    return {
      summary:
        summaryText.substring(0, 500) + (summaryText.length > 500 ? '...' : ''),
      location: locationText || 'See event description for details',
    };
  }

  /**
   * Orchestrates the scraping of a hub page based on the config flag.
   */
  private async processHubPage(config: ScraperConfig): Promise<any[]> {
    try {
      const { data } = await axios.get(config.url);
      const $ = cheerio.load(data);

      // --- DECISION POINT: Checks the boolean flag ---
      if (config.scrapeIndividualPages) {
        this.logger.log(
          `[${config.sourceName}] Deep scraping individual pages...`,
        );
        const articleUrls = this.extractUrlsFromHub($, config);
        const results = await Promise.allSettled(
          articleUrls.map((url) => this.scrapeDetailPage(url, config)),
        );
        return results
          .filter((r) => r.status === 'fulfilled' && r.value)
          .map((r) => (r as PromiseFulfilledResult<any>).value);
      } else {
        this.logger.log(`[${config.sourceName}] Performing hub-only scrape...`);
        return this.extractDataFromHub($, config);
      }
    } catch (error) {
      this.logger.error(
        `[${config.sourceName}] Failed to scrape hub page ${config.url}`,
        error.message,
      );
      return [];
    }
  }

  /**
   * For Strategy A: Extracts all data directly from the hub page's HTML.
   */
  private extractDataFromHub(
    $: cheerio.CheerioAPI,
    config: ScraperConfig,
  ): any[] {
    const items: any[] = [];
    const itemSelector =
      config.selectors.itemContainerSelector ||
      config.selectors.itemLinkSelector;

    $(itemSelector).each((_, element) => {
      const tile = $(element);
      const title = tile.find(config.selectors.titleSelector).text().trim();

      // Get the link - it might be on the container itself or inside it
      let relativeUrl = tile.attr('href');
      if (!relativeUrl && config.selectors.itemLinkSelector) {
        relativeUrl = tile.find(config.selectors.itemLinkSelector).attr('href');
      }

      if (title && relativeUrl) {
        const baseData = {
          title,
          url: relativeUrl.startsWith('http')
            ? relativeUrl
            : new URL(relativeUrl, config.url).href,
          source: config.sourceName,
        };

        let specificData = {};

        if (config.dataType === 'event') {
          // Check if there's a custom parser for this site
          if (config.customParser) {
            specificData = config.customParser(tile, config);
          } else {
            // Default event parsing
            const date = tile.find(config.selectors.dateSelector).text().trim();
            const location = tile
              .find(config.selectors.locationSelector)
              .text()
              .trim();
            specificData = { date, location };
          }
        } else {
          // Default to resource
          if (config.customParser) {
            specificData = config.customParser(tile, config);
          } else {
            const summary = tile
              .find(config.selectors.summarySelector)
              .text()
              .trim();
            const imageElement = tile.find(config.selectors.imageSelector);
            const imageUrl = imageElement ? imageElement.attr('src') : null;
            specificData = { summary, imageUrl };
          }
        }

        items.push({ ...baseData, ...specificData });
      }
    });

    this.logger.log(`Extracted ${items.length} items directly from hub.`);
    return items;
  }

  /**
   * For Strategy B: Extracts only the URLs from the hub page's HTML.
   */
  private extractUrlsFromHub(
    $: cheerio.CheerioAPI,
    config: ScraperConfig,
  ): string[] {
    const urls = new Set<string>();
    const linkSelector =
      config.selectors.itemLinkSelector ||
      config.selectors.itemContainerSelector;
    $(linkSelector).each((_, element) => {
      let href = $(element).attr('href');
      if (!href && config.selectors.itemLinkSelector) {
        href = $(element).find(config.selectors.itemLinkSelector).attr('href');
      }
      if (href) {
        urls.add(new URL(href, config.url).href);
      }
    });
    this.logger.log(`Found ${urls.size} URLs to process individually.`);
    return Array.from(urls);
  }

  /**
   * For Strategy B: Scrapes a single final article page.
   */
  private async scrapeDetailPage(
    url: string,
    config: ScraperConfig,
  ): Promise<any | null> {
    try {
      const { data } = await axios.get(url, { timeout: 10000 });
      const $ = cheerio.load(data);
      const title = $(config.selectors.articleTitleSelector)
        .first()
        .text()
        .trim();
      const summary = $(config.selectors.articleSummarySelector)
        .first()
        .text()
        .trim();

      if (!title || !summary) return null;

      return { title, summary, url, source: config.sourceName };
    } catch (error) {
      this.logger.warn(
        `[${config.sourceName}] Failed to scrape individual page ${url}`,
        error.message,
      );
      return null;
    }
  }
}
