// src/onboarding/onboarding.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OnboardingController } from './onboarding.controller';
import { User, UserSchema } from 'src/users/user.schema';
import { UsersModule } from 'src/users/users.module';
import { ActionsModule } from 'src/actions/actions.module';
import { OnboardingCompleteGuard } from './onboarding-complete.guard';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    UsersModule,
    ActionsModule,
  ],
  controllers: [OnboardingController],
  providers: [OnboardingCompleteGuard],
  exports: [OnboardingCompleteGuard],
})
export class OnboardingModule { }