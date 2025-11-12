import { Module } from '@nestjs/common';
import { VaccinationsController } from './vaccinations.controller';
import { VaccinationsService } from './vaccinations.service';
import { Vaccination, VaccinationSchema } from './schemas/vaccination.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Vaccination.name, schema: VaccinationSchema }
    ]),
    UsersModule
  ],
  controllers: [VaccinationsController],
  providers: [VaccinationsService]
})
export class VaccinationsModule { }
