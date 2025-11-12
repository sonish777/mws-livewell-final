import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  async getNearbyHospitals(lat: number, lon: number, limit = 5) {
    try {
      // --- 1. Search hospitals near location ---
      const searchRes = await axios.get(
        'https://nominatim.openstreetmap.org/search',
        {
          params: {
            q: 'hospital',
            format: 'json',
            limit,
            lat,
            lon,
            addressdetails: 1,
            extratags: 1,
          },
          headers: { 'User-Agent': 'LiveWellApp/1.0 (your-email@example.com)' },
        },
      );

      const hospitals = searchRes.data;

      // --- 2. Lookup each hospital to get contact info ---
      const results: Array<Record<string, any>> = [];

      for (const h of hospitals) {
        try {
          const osmId = `${h.osm_type[0].toUpperCase()}${h.osm_id}`; // e.g., N123456
          const lookupRes = await axios.get(
            'https://nominatim.openstreetmap.org/lookup',
            {
              params: {
                osm_ids: osmId,
                format: 'json',
                extratags: 1,
              },
              headers: {
                'User-Agent': 'LiveWellApp/1.0 (your-email@example.com)',
              },
            },
          );

          const tags = lookupRes.data[0]?.extratags || {};
          const contact = tags.phone || tags['contact:phone'] || 'N/A';

          results.push({
            name: h.display_name || h.type || 'Hospital',
            address: h.display_name,
            lat: h.lat,
            lon: h.lon,
            contact,
          });
        } catch (err) {
          console.log(`Lookup failed for ${h.osm_id}: ${err.message}`);
          results.push({
            name: h.display_name || h.type || 'Hospital',
            address: h.display_name,
            lat: h.lat,
            lon: h.lon,
            contact: 'N/A',
          });
        }
      }

      return results;
    } catch (err) {
      console.log(`Failed to fetch hospitals: ${err.message}`);
      return [];
    }
  }
}
