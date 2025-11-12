import { Controller, Get, Query } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('hospitals')
  async getNearbyHospitals(
    @Query('lat') lat: string,
    @Query('lon') lon: string,
  ) {
    if (!lat || !lon) return { message: 'Provide lat and lon query params' };
    const hospitals = await this.appService.getNearbyHospitals(
      Number(lat),
      Number(lon),
    );
    return { data: hospitals };
  }
}
