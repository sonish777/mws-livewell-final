// backend/src/seed.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FrailtyAssessmentForm } from './frailty/schemas/frailty-assessment-form.schema';

async function seedDefaultFrailtyAssessment(
  formModel: Model<FrailtyAssessmentForm>,
) {
  const existing = await formModel
    .findOne({ name: 'fatigue-resistance-assessment' })
    .exec();
  if (existing) return;

  const form = new formModel({
    name: 'fatigue-resistance-assessment',
    description:
      'Frailty assessment form covering fatigue, resistance, ambulation, illness, and weight loss.',
    version: 1,
    isActive: true, // active by default
    fields: [
      {
        label:
          'Fatigue: How much of the time during the past 4 weeks did you feel tired?',
        type: 'select',
        options: ['All or most of the time', 'None or some of the time'],
        required: true,
        order: 1,
        scoreMapping: {
          'All or most of the time': 1,
          'None or some of the time': 0,
        },
      },
      {
        label:
          'Resistance: By yourself and not using aids, do you have any difficulty walking up 10 steps without resting?',
        type: 'select',
        options: ['Yes', 'No'],
        required: true,
        order: 2,
        scoreMapping: {
          Yes: 1,
          No: 0,
        },
      },
      {
        label:
          'Ambulation: By yourself and not using aids, do you have any difficulty walking several hundred yards?',
        type: 'select',
        options: ['Yes', 'No'],
        required: true,
        order: 3,
        scoreMapping: {
          Yes: 1,
          No: 0,
        },
      },
      {
        label:
          'Illness: Did a doctor ever tell you that you have the following diagnosis (check all that apply)?',
        type: 'multi-select',
        options: [
          'Angina',
          'Arthritis',
          'Asthma',
          'Stroke',
          'Cancer',
          'Chronic lung disease',
          'Diabetes',
          'Heart attack',
          'Kidney disease',
          'Hypertension',
        ],
        required: false,
        order: 4,
        scoreMapping: {
          default: 1, // 1 point if at least minSelected selected
          minSelected: 1, // adjust threshold if needed
        },
      },
      {
        label:
          'Loss of weight: Have you had weight loss of > 5% from your weight 1 year ago?',
        type: 'select',
        options: ['Yes', 'No'],
        required: true,
        order: 5,
        scoreMapping: {
          Yes: 1,
          No: 0,
        },
      },
    ],
  });

  await form.save();
  console.log('Default frailty assessment seeded');
}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  // Seed default frailty assessment form
  const formModel = app.get<Model<FrailtyAssessmentForm>>(
    getModelToken(FrailtyAssessmentForm.name),
  );
  await seedDefaultFrailtyAssessment(formModel);

  await app.close();
}

bootstrap().catch((err) => {
  console.log(err);
  process.exit(1);
});
