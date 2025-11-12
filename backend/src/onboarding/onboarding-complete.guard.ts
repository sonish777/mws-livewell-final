// src/onboarding/onboarding-complete.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class OnboardingCompleteGuard implements CanActivate {
    constructor(private usersService: UsersService) { }

    async canActivate(context: ExecutionContext) {
        const request = context.switchToHttp().getRequest();
        const userId = request.user?.id;

        if (!userId) {
            throw new ForbiddenException('User not authenticated');
        }

        const user = await this.usersService.getUserById(userId);

        if (!user || !user.onboarding_completed) {
            throw new ForbiddenException('Complete onboarding first');
        }

        return true;
    }
}