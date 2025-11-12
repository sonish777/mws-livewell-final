import * as cheerio from 'cheerio';

export interface ScraperConfig {
  sourceName: string;
  dataType: 'resource' | 'event';
  type: 'hub' | 'direct';
  url: string;
  scrapeIndividualPages: boolean;
  selectors: {
    itemContainerSelector?: string;
    itemLinkSelector?: string;

    // --- Common Selectors ---
    titleSelector: string;

    // --- Resource-Specific Selectors ---
    summarySelector?: string;
    imageSelector?: string;
    articleTitleSelector?: string;
    articleSummarySelector?: string;

    // --- Event-Specific Selectors ---
    dateSelector?: string; // <-- ADD THIS
    locationSelector?: string; // <-- ADD THIS
    articleDateSelector?: string; // <-- ADD THIS
    articleLocationSelector?: string; // <-- ADD THIS
  };
  customParser?: (
    tile: cheerio.Cheerio<any>,
    config: ScraperConfig,
  ) => {
    date?: string;
    location?: string;
    summary?: string;
  };
}

interface EventDetailPageSelectorSet {
  domainContains: string; // e.g., 'eventbrite.com'
  titleSelector: string;
  dateSelector: string;
  locationSelector: string;
  summarySelector: string;
  scrapeMethod?: string;
}

export interface EventScraperConfig extends ScraperConfig {
  detailPageSelectors: EventDetailPageSelectorSet[];
}

export const allSiteConfigs: ScraperConfig[] = [
  {
    sourceName: 'Healthdirect Australia',
    dataType: 'resource', // <-- Add data type
    type: 'hub',
    url: 'https://www.healthdirect.gov.au/seniors-health',
    scrapeIndividualPages: false,
    selectors: {
      // 1. Selector for the repeating article tile container.
      itemContainerSelector: 'a.main_content-theme-tile',
      // Selectors for elements *inside* the itemContainerSelector on the hub page.
      // 2. Selector for the title within the tile.
      titleSelector: 'h4',
      imageSelector: 'img.main_content-theme-tile-image',
      // 3. Selector for the summary paragraph within the tile.
      summarySelector: 'p',
    },
  },
  //   {
  //     sourceName: 'Australian Frailty Network',
  //     type: 'direct', // This page is the content itself
  //     url: 'https://www.afn.org.au/managing-frailty/',
  //     selectors: {
  //       titleSelector: 'h1.entry-title',
  //       summarySelector: 'div.entry-content p',
  //     },
  //   },
  //   {
  //     sourceName: 'NSW ACI',
  //     type: 'hub',
  //     url: 'https://aci.health.nsw.gov.au/networks/aged-health/resources/frailty',
  //     selectors: {
  //       // Each resource is in a div with class 'search-results__item'
  //       itemContainerSelector: 'div.search-results__item',
  //       // The link is the first 'a' tag inside the container
  //       itemLinkSelector: 'a',
  //       // On the final pages (which are often PDFs or external), we can't scrape further.
  //       // So for this one, we grab the title/summary from the hub page itself.
  //       titleSelector: 'h3', // Title is in an h3 inside the container
  //       summarySelector: 'div.search-results__item-description', // Summary is in this div
  //     },
  //   },
  // Additional sites can be added here following the same pattern.
];

export const eventSiteConfigs: EventScraperConfig[] = [
  {
    sourceName: 'National Seniors Australia',
    dataType: 'event',
    type: 'hub',
    url: 'https://nationalseniors.com.au/events',
    scrapeIndividualPages: true, // All data is on the hub page
    selectors: {
      itemContainerSelector: 'div.column',
      itemLinkSelector: 'h3 a', // The link is inside the h3 tag
      titleSelector: '',
    },
    detailPageSelectors: [
      {
        // Rules for Eventbrite pages
        domainContains: 'eventbrite.com',
        scrapeMethod: 'json-ld',
        titleSelector: 'h1.event-title',
        dateSelector: 'span[data-testid="event-start-date"]',
        locationSelector: 'p.location-info__address-text',
        summarySelector: 'div[data-testid="event-description"]',
      },
      {
        domainContains: 'go.nationalseniors.com.au',
        scrapeMethod: 'html',
        titleSelector: '#section-1 p strong',
        dateSelector: '#section-1 h3',
        locationSelector: '#section-2-left',
        summarySelector: '#section-2-left',
      },
    ],
  },
  {
    sourceName: 'Seniors Card SA',
    dataType: 'event',
    type: 'hub',
    url: 'https://www.seniorscard.sa.gov.au/weekendplus/whats-on',
    scrapeIndividualPages: false, // All data is on the hub page
    selectors: {
      itemContainerSelector: '.feature-slider li',
      itemLinkSelector: 'a', // The link wraps the entire feature-item
      titleSelector: 'h4.feature-item__title',
      dateSelector: '.feature-item__text p', // Contains location and date together
      locationSelector: '.feature-item__text p', // Same element, you'll need to parse it
    },
    detailPageSelectors: [], // Not needed since we're not scraping individual pages
    customParser: (tile) => {
      const dateLocationText = tile.find('.feature-item__text p').text().trim();

      if (!dateLocationText) {
        return { date: '', location: '' };
      }

      // Format: "Location, Day, Date1 - Date2 Year"
      // Examples:
      // "Adelaide, Saturday, 18 October - Sunday, 19 October 2025"
      // "Cummins, Saturday, 11 October 2025"
      const parts = dateLocationText.split(',').map((p) => p.trim());

      if (parts.length < 2) {
        return { date: dateLocationText, location: '' };
      }

      let location = parts[0];
      if (!location?.includes('SA') || !location?.includes('South Australia')) {
        location = location.concat(', South Australia');
      }
      const date = parts.slice(1).join(', ');

      return { location, date };
    },
  },
];
