import {
  Controller,
  Post,
  Body,
  Req,
  Get,
  UseGuards,
  Delete,
  Param,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RemindersService } from './reminders.service';
import { CreateReminderDto } from './dtos/create-reminder.dto';
import { AuthGuard } from 'src/auth/auth-guard';
import { ParamIdDto } from './dtos/params-id.dto';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@ApiTags('Reminders')
@Controller('reminders')
@UseGuards(AuthGuard, OnboardingCompleteGuard)
@ApiBearerAuth()
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Post()
  async createReminder(@Body() dto: CreateReminderDto, @Req() req) {
    const userId = req.user.id;
    return this.remindersService.createReminder(userId, dto);
  }

  @Get()
  async getUserReminders(@Req() req) {
    const userId = req.user.id;
    return this.remindersService.getUserReminders(userId);
  }

  @Delete(':id')
  async deleteReminder(@Param() paramId: ParamIdDto, @Req() req) {
    const userId = req.user.id;
    return this.remindersService.deleteReminder(userId, paramId.id);
  }
}
