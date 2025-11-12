import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Event, EventDocument } from './schemas/event.schema';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import axios from 'axios';
import { UserEventsService } from 'src/user-events/user-events.service';

dayjs.extend(utc);
dayjs.extend(timezone);

@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);
  private geocodeCache = new Map<
    string,
    { latitude: number; longitude: number }
  >();

  constructor(
    @InjectModel(Event.name) private eventModel: Model<EventDocument>,
    private readonly userEventService: UserEventsService,
  ) {}

  /**
   * Save an array of events, skipping duplicates based on URL
   */
  async saveEvents(events: Partial<Event>[]): Promise<void> {
    for (const evt of events) {
      await this.saveIfNotExists(evt);
    }
  }

  /**
   * Find an event by its URL
   */
  async findByUrl(url: string): Promise<Event | null> {
    try {
      return this.eventModel.findOne({ url }).exec();
    } catch (err) {
      this.logger.error(`Failed to find event by URL: ${url}`, err);
      return null;
    }
  }

  /**
   * Create a new event
   */
  async createEvent(eventData: Partial<Event>): Promise<Event | null> {
    try {
      const eventDataWithCoords = await this.tagGeoLocation(eventData);
      return this.eventModel.create(eventDataWithCoords);
    } catch (err) {
      this.logger.error(`Failed to create event: ${eventData.title}`, err);
      return null;
    }
  }

  /**
   * Save an event only if it doesn't already exist
   */
  async saveIfNotExists(eventData: Partial<Event>): Promise<Event | null> {
    const existing = await this.findByUrl(eventData.url || '');
    if (!existing) {
      this.logger.log(`Saving new event: "${eventData.title}"`);
      return this.createEvent(eventData);
    } else {
      this.logger.log(`Skipped duplicate event: "${eventData.title}"`);
      return null;
    }
  }

  private getTodayMidnight(): Date {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }

  private parseEventDate(dateString: string): Date | null {
    const formats = [
      'ddd, D MMM YYYY HH:mm:ss [GMT]',
      'D MMMM YYYY H:mm A',
      'D MMMM YYYY H:mm',
      'D MMMM YYYY',
    ];

    let cleanedString = dateString
      .replace(/(\d+)(st|nd|rd|th)/g, '$1')
      .replace(/\s(AEST|AEDT|for a .* start|start for .* PM)/gi, '')
      .trim();

    // Handle ranges like "17 October - 18 October 2025"
    const rangeMatch = cleanedString.match(
      /([0-9]{1,2} [A-Za-z]+)(?:\s-\s([0-9]{1,2} [A-Za-z]+))?\s(\d{4})/,
    );
    if (rangeMatch) {
      const startDayMonth = rangeMatch[1];
      const year = rangeMatch[3];
      cleanedString = `${startDayMonth} ${year}`; // Use start date
    }

    cleanedString = cleanedString.replace(/(\d{1,2}:\d{2})(AM|PM)/gi, '$1 $2');

    const dayJsDate = dayjs(cleanedString, formats, true);

    if (dayJsDate.isValid()) {
      return dayJsDate.toDate();
    }

    console.warn(
      `[Date Parsing Failed] Could not parse: "${dateString}" (cleaned: "${cleanedString}")`,
    );
    return null;
  }

  async geocodeAddressMapbox(address: string) {
    // Check cache first
    if (this.geocodeCache.has(address)) {
      this.logger.log(`Using cached coordinates for: ${address}`);
      return this.geocodeCache.get(address);
    }

    const accessToken = process.env.MAPBOX_ACCESS_TOKEN;
    if (!accessToken) {
      this.logger.error(
        'MAPBOX_ACCESS_TOKEN not found in environment variables',
      );
      return { latitude: '', longitude: '' };
    }

    const encoded = encodeURIComponent(address);
    // Bias results to Australia by adding country code
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${accessToken}&country=AU&limit=1&autocomplete=false`;

    try {
      const response = await axios.get(url, { timeout: 10000 });

      if (response.data?.features && response.data.features.length > 0) {
        const [longitude, latitude] = response.data.features[0].center;

        const result = {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
        };

        // Cache the result
        this.geocodeCache.set(address, result);
        this.logger.log(`Successfully geocoded: ${address}`);

        return result;
      }

      this.logger.warn(`No geocoding results found for: ${address}`);
      return { latitude: '', longitude: '' };
    } catch (error) {
      this.logger.error(
        `Geocoding failed for address: ${address}`,
        error.message,
      );
      return { latitude: '', longitude: '' };
    }
  }

  /**
   * Fetches all events and filters them down to upcoming events (today or later).
   */
  async getUpcomingEvents(options: {
    lat?: number;
    lng?: number;
    radius?: number;
    userId: string;
  }): Promise<Event[]> {
    const { lat, lng, radius, userId } = options;
    const events: EventDocument[] = await this.eventModel.find().exec();
    const today: Date = this.getTodayMidnight();
    const todayTimestamp: number = today.getTime();

    let upcomingEvents = events
      .map((event) => {
        const eventObject = event.toObject();
        const parsedDate = this.parseEventDate(eventObject.date);
        return { ...eventObject, parsedDate };
      })
      .filter((eventWithDate) => {
        if (!eventWithDate.parsedDate) {
          return false;
        }
        return eventWithDate.parsedDate.getTime() >= todayTimestamp;
      })
      .map((event) => {
        const { parsedDate, ...originalEvent } = event;
        return originalEvent;
      });

    if (lat && lng && radius) {
      const radiusInMeters = radius * 1000;

      upcomingEvents = await this.eventModel
        .find({
          _id: { $in: upcomingEvents.map((e) => e._id) },
          coordinates: {
            $nearSphere: {
              $geometry: {
                type: 'Point',
                coordinates: [lng, lat], // GeoJSON expects [lng, lat]
              },
              $maxDistance: radiusInMeters,
            },
          },
        })
        .lean()
        .exec();
    }

    const interests = await this.userEventService.getUserInterests(userId);

    const interestMap = new Map<string, string>();
    interests.forEach((i) => interestMap.set(i.event_id.toString(), i.status));

    return upcomingEvents.map((event) => ({
      ...event,
      isInterested: !!interestMap.get(event._id.toString()),
    }));
  }

  async tagGeoLocation(event: Partial<Event>) {
    try {
      if (!event.location) return event;

      // Check if we already have coordinates for this location in the database
      const existingEvent = await this.eventModel
        .findOne({
          location: event.location,
          coordinates: { $exists: true, $ne: [] },
        })
        .exec();

      if (existingEvent && existingEvent.coordinates?.length === 2) {
        this.logger.log(
          `Reusing coordinates from existing event for: ${event.location}`,
        );
        event.coordinates = existingEvent.coordinates;
        return event;
      }

      this.logger.log(`Attempting to geocode location: ${event.location}`);

      // Use Mapbox (change to geocodeAddressLocationIQ or geocodeAddressPositionstack if preferred)
      const coords = await this.geocodeAddressMapbox(event.location);

      if (coords?.latitude && coords?.longitude) {
        event.coordinates = [Number(coords.longitude), Number(coords.latitude)];
        this.logger.log(
          `Successfully tagged coordinates for: ${event.location}`,
        );
      } else {
        this.logger.warn(`Could not get coordinates for: ${event.location}`);
      }
    } catch (error) {
      this.logger.error(
        `Failed to tag geolocation for: ${event.location}`,
        error,
      );
    }
    return event;
  }
}
