import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './user.schema';
import { UpdateDietaryPreferencesDto } from './dto/update-dietary.dto';
import { UpdateProfileDto } from './dto/update-user-profile.dto';
import { OnboardingProfileDto } from 'src/onboarding/dto/onboarding-profile.dto';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) { }

  // Create user or return existing
  async createUser(data: { uid: string; email: string; name: string }) {
    // Check if user already exists
    let user = await this.userModel.findOne({ uid: data.uid });
    if (user) {
      return { message: 'User already exists', user };
    }

    // Save new user
    user = new this.userModel(data);
    await user.save();
    return { message: 'User created', user };
  }

  // Get user by Firebase UID
  async getUserByUid(uid: string) {
    return this.userModel.findOne({ uid });
  }

  // Get user by Firebase UID
  async findById(id: Types.ObjectId) {
    return this.userModel.findOne({ _id: id });
  }

  async getUserById(id: string) {
    return this.userModel.findById(id).lean();
  }

  // Update user info (optional for later)
  async updateUser(uid: string, updateData: Partial<User>) {
    return this.userModel.findOneAndUpdate({ uid }, updateData, { new: true });
  }

  async getUsersWithFcm(limit = 2, ids: string[] = []) {
    const query: any = { fcmToken: { $exists: true, $ne: null } };

    if (ids.length > 0) {
      query.uid = { $in: ids };
    }

    return this.userModel.find(query).limit(limit).exec();
  }

  async getDietaryPreferences(userId: string) {
    const userDietPrefs = await this.userModel
      .findById(userId)
      .select(`dietaryPreferences allergies -_id`)
      .exec();
    if (!userDietPrefs) throw new NotFoundException('User not found');
    return userDietPrefs;
  }

  async updateDietaryPreferences(
    userId: string,
    updateDto: UpdateDietaryPreferencesDto,
  ) {
    const updated = await this.userModel
      .findByIdAndUpdate(
        userId,
        { $set: updateDto },
        { new: true, runValidators: true },
      )
      .select('dietaryPreferences allergies')
      .exec();

    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  async findNotInGivenIds(ids: string[]) {
    return this.userModel
      .find({
        _id: { $nin: ids },
      })
      .exec();
  }

  async findInGivenIds(ids: string[], query: any = {}) {
    return this.userModel.find({ _id: { $in: ids }, ...query }).exec();
  }

  async updateProfile(userId: string, data: UpdateProfileDto) {
    return this.userModel.findByIdAndUpdate(
      userId,
      { $set: data },
      { new: true, runValidators: true }
    );
  }

  async completeOnboardingProfile(userId: string, data: OnboardingProfileDto) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new BadRequestException('User not found');

    // Validate onboarding stage
    if (user.onboarding_stage !== 'signup' && user.onboarding_stage !== 'profile_update') {
      throw new BadRequestException('Profile update stage already completed');
    }

    // Update all fields (validation already done by class-validator)
    Object.assign(user, data);

    // Progress onboarding
    user.onboarding_stage = 'profile_update';

    await user.save();
    return user;
  }

  async completeProfileStage(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new BadRequestException('User not found');

    if (user.onboarding_stage !== 'profile_update') {
      throw new BadRequestException('Invalid onboarding stage');
    }

    user.onboarding_stage = 'frailty_assessment';
    return user.save();
  }

  async completeFrailtyStage(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new BadRequestException('User not found');

    if (user.onboarding_stage !== 'frailty_assessment') {
      throw new BadRequestException('Invalid onboarding stage');
    }

    user.onboarding_stage = 'goal_selection';
    return user.save();
  }

  async completeGoalSelection(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new BadRequestException('User not found');

    if (user.onboarding_stage !== 'goal_selection') {
      throw new BadRequestException('Invalid onboarding stage');
    }

    user.onboarding_stage = 'completed';
    user.onboarding_completed = true;
    user.onboarding_completed_at = new Date();
    return user.save();
  }

  async getOnboardingStatus(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new BadRequestException('User not found');
    console.log(user)
    return {
      current_stage: user.onboarding_stage || "signup",
      completed: user.onboarding_completed || false,
      completed_at: user.onboarding_completed_at || null,
    };
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new BadRequestException('User not found');

    return {
      name: user.name,
      email: user.email,
      dietaryPreferences: user.dietaryPreferences,
      allergies: user.allergies,
      address: {
        address_line1: user.address_line1,
        address_line2: user.address_line2,
        city: user.city,
        state: user.state,
        postal_code: user.postal_code,
        country: user.country,
      },
      social_context: {
        living_situation: user.living_situation,
        has_caregiver: user.has_caregiver,
        emergency_contact_name: user.emergency_contact_name,
        emergency_contact_phone: user.emergency_contact_phone,
        social_support_level: user.social_support_level,
      },
      health_metrics: {
        height: user.height,
        weight: user.weight,
        measurement_system: user.measurement_system,
      },
      frailtyScore: user.frailtyScore,
    };
  }
}
