import { Module } from '@nestjs/common';
import { FrailtyController } from './frailty.controller';
import { FrailtyService } from './frailty.service';
import { MongooseModule } from '@nestjs/mongoose';
import {
  FrailtyAssessmentForm,
  FrailtyAssessmentFormSchema,
} from './schemas/frailty-assessment-form.schema';
import {
  FrailtyAssessmentResponse,
  FrailtyAssessmentResponseSchema,
} from './schemas/frailty-assessment-response.schema';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FrailtyAssessmentForm.name, schema: FrailtyAssessmentFormSchema },
      {
        name: FrailtyAssessmentResponse.name,
        schema: FrailtyAssessmentResponseSchema,
      },
    ]),
    UsersModule,
  ],
  controllers: [FrailtyController],
  providers: [FrailtyService],
  exports: [FrailtyService]
})
export class FrailtyModule {}
