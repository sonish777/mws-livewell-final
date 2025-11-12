import { Body, Controller, Get, NotFoundException, Patch, Req, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './user.schema';
import { Model } from 'mongoose';
import { UsersService } from './users.service';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth-guard';
import { UpdateDietaryPreferencesDto } from './dto/update-dietary.dto';
import { UpdateProfileDto } from './dto/update-user-profile.dto';
import { OnboardingCompleteGuard } from 'src/onboarding/onboarding-complete.guard';

@Controller('users')
@ApiBearerAuth()
@UseGuards(AuthGuard, OnboardingCompleteGuard)
export class UsersController {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly usersService: UsersService,
  ) { }

  async getUserByUid(uid: string) {
    return this.userModel.findOne({ uid });
  }

  @Get('dietary-preferences')
  async getDietaryPreferences(@Req() req) {
    return this.usersService.getDietaryPreferences(req.user.id);
  }

  @Patch('dietary-preferences')
  async updateDietaryPreferences(
    @Body() body: UpdateDietaryPreferencesDto,
    @Req() req,
  ) {
    return this.usersService.updateDietaryPreferences(req.user.id, body);
  }

  @Get('profile')
  @UseGuards(OnboardingCompleteGuard)
  @ApiOperation({ summary: 'Get user profile' })
  async getProfile(@Req() req) {
    return this.usersService.getProfile(req.user.id);
  }

  @Patch('profile')
  @UseGuards(OnboardingCompleteGuard)
  @ApiOperation({
    summary: 'Update user profile',
    description: 'Update any profile field. Required fields (name, address, emergency contact, etc.) cannot be set to empty values.'
  })
  async updateProfile(@Body() body: UpdateProfileDto, @Req() req) {
    const updated = await this.usersService.updateProfile(req.user.id, body);
    if (!updated) {
      throw new NotFoundException("User not found");
    }
    return {
      success: true,
      message: 'Profile updated successfully',
      user: {
        name: updated.name,
        email: updated.email,
        dietaryPreferences: updated.dietaryPreferences,
        allergies: updated.allergies,
        address: {
          address_line1: updated.address_line1,
          address_line2: updated.address_line2,
          city: updated.city,
          state: updated.state,
          postal_code: updated.postal_code,
          country: updated.country,
        },
        social_context: {
          living_situation: updated.living_situation,
          has_caregiver: updated.has_caregiver,
          emergency_contact_name: updated.emergency_contact_name,
          emergency_contact_phone: updated.emergency_contact_phone,
          social_support_level: updated.social_support_level,
        },
        health_metrics: {
          height: updated.height,
          weight: updated.weight,
          measurement_system: updated.measurement_system,
        },
      }
    };
  }
}
