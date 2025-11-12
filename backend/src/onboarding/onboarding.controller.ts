// src/onboarding/onboarding.controller.ts
import {
    BadRequestException,
    Body,
    Controller,
    Get,
    NotFoundException,
    Post,
    Req,
    UseGuards
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActionsService } from 'src/actions/actions.service';
import { SelectSuggestionsDto } from 'src/actions/dto/select-suggestions.dto';
import { AuthGuard } from 'src/auth/auth-guard';
import { UsersService } from 'src/users/users.service';
import { OnboardingProfileDto } from './dto/onboarding-profile.dto';

@ApiTags('onboarding')
@ApiBearerAuth()
@Controller('onboarding')
@UseGuards(AuthGuard)
export class OnboardingController {
    constructor(
        private readonly usersService: UsersService,
        private readonly actionsService: ActionsService,
    ) { }

    @Get('status')
    @ApiOperation({ summary: 'Get current onboarding status' })
    async getStatus(@Req() req) {
        return this.usersService.getOnboardingStatus(req.user.id);
    }

    @Post('profile')
    @ApiOperation({ summary: 'Update profile during onboarding (step 1)' })
    async updateProfile(@Req() req, @Body() body: OnboardingProfileDto) {
        // Update profile
        const updatedUser = await this.usersService.completeOnboardingProfile(
            req.user.id, 
            body
        );
        await this.usersService.completeProfileStage(req.user.id);
        // Progress to next stage

        return {
            success: true,
            message: 'Profile updated successfully',
            next_stage: 'frailty_assessment',
            user: {
                name: updatedUser.name,
                onboarding_stage: updatedUser.onboarding_stage,
            }
        };
    }

    @Post('goals/select')
    @ApiOperation({ summary: 'Select goals during onboarding (step 3)' })
    async selectGoals(@Req() req, @Body() body: SelectSuggestionsDto) {
        const user = await this.usersService.getUserById(req.user.id);
        if (!user) {
            throw new NotFoundException("User not found")
        }
        // Validate onboarding stage
        if (user.onboarding_stage !== 'goal_selection') {
            throw new BadRequestException(
                'Complete previous onboarding steps first'
            );
        }

        // Validate minimum 2 goals
        if (body.suggestedActionIds.length < 2) {
            throw new BadRequestException('You must select at least 2 goals');
        }

        // Select the goals
        const selectedActions = await this.actionsService.selectSuggestions(
            req.user.id,
            body.suggestedActionIds
        );

        // Complete onboarding
        await this.usersService.completeGoalSelection(req.user.id);

        return {
            success: true,
            message: 'Goals selected successfully. Onboarding completed!',
            selected_goals: selectedActions,
            onboarding_completed: true,
            next_stage: 'completed',
        };
    }

    @Get('goals/suggestions')
    @ApiOperation({ summary: 'Get suggested goals for selection' })
    async getSuggestedGoals(@Req() req) {
        const user = await this.usersService.findById(req.user.id);
        if (!user) {
            throw new NotFoundException("User not found")
        }
        // Validate onboarding stage
        if (user.onboarding_stage !== 'goal_selection' && user.onboarding_stage !== 'completed') {
            throw new BadRequestException(
                'Complete frailty assessment first'
            );
        }

        const suggestions = await this.actionsService.getOrCreateSuggestions(user as any);

        return {
            suggestions,
            minimum_required: 2,
            message: 'Select at least 2 goals to complete onboarding',
        };
    }
}