// scripts/achievement-test-helpers.ts
// Helper functions to manually trigger achievement tests

import { NestFactory } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserActionCompletionDocument } from 'src/user-actions/schemas/user-action-completion.schema';
import { UserActionDocument } from 'src/user-actions/schemas/user-action.schema';
import { AchievementTrackerService } from '../src/achievements/achievement-tracker.service';
import { AppModule } from 'src/app.module';

class AchievementTestHelpers {
    constructor(
        private completionModel: Model<UserActionCompletionDocument>,
        private actionModel: Model<UserActionDocument>,
        private trackerService: AchievementTrackerService,
    ) { }

    /**
     * Create N consecutive day completions for streak testing
     */
    async createConsecutiveDays(userId: string, days: number) {
        console.log(`Creating ${days} consecutive day completions for user ${userId}...`);

        const userObjectId = new Types.ObjectId(userId);

        // ✅ Fetch real user actions linked to this user
        const userActions = await this.actionModel.find({ user_id: userObjectId }).lean();

        if (!userActions || userActions.length === 0) {
            console.log('❌ No user actions found for this user. Please create actions first.');
            return;
        }

        // Use the first action as the default, or all if you want variety
        const actionIds = userActions.map((a) => a._id);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i < days; i++) {
            const completionDate = new Date(today);
            completionDate.setDate(completionDate.getDate() - i);
            completionDate.setHours(12, 0, 0, 0);

            // ✅ Create completion linked to existing action(s)
            await this.completionModel.create({
                user_id: userObjectId,
                action_ids: [actionIds[i % actionIds.length]], // rotate actions if multiple
                completed_at: completionDate,
                frequency: 'daily',
            });
        }

        // ✅ Trigger streak check afterwards
        await this.trackerService.onDayComplete(userId);
        console.log(`✅ Created ${days} consecutive days using real user actions`);
    }

    /**
     * Simulate multiple goal completions
     */
    async simulateGoalCompletions(userId: string, count: number) {
        console.log(`Simulating ${count} goal completions...`);

        const action = await this.actionModel.findOne({ user_id: new Types.ObjectId(userId) });

        if (!action) {
            console.log('❌ No actions found for this user');
            return;
        }

        await this.trackerService.onGoalCompletion(
            userId,
            action.id.toString(),
            count
        );

        console.log(`✅ Simulated ${count} completions`);
    }

    /**
     * Clear all completions for a user (for testing)
     */
    async clearCompletions(userId: string) {
        await this.completionModel.deleteMany({ user_id: new Types.ObjectId(userId) });
        console.log('✅ Cleared all completions');
    }

    /**
     * Get current streak
     */
    async getCurrentStreak(userId: string) {
        const completions = await this.completionModel
            .find({ user_id: new Types.ObjectId(userId) })
            .sort({ completed_at: -1 })
            .lean();

        let streak = 0;
        let currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);

        for (const completion of completions) {
            const day = new Date(completion.completed_at);
            day.setHours(0, 0, 0, 0);

            const diffDays = Math.round(
                (currentDate.getTime() - day.getTime()) / (1000 * 60 * 60 * 24),
            );

            if (diffDays === 0 || diffDays === 1) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }

        console.log(`Current streak: ${streak} days`);
        return streak;
    }
}

// ===== CLI COMMANDS =====

async function main() {
    const app = await NestFactory.createApplicationContext(AppModule);

    const completionModel = app.get<Model<UserActionCompletionDocument>>('UserActionCompletionModel');
    const actionModel = app.get<Model<UserActionDocument>>('UserActionModel');
    const trackerService = app.get(AchievementTrackerService);

    const helpers = new AchievementTestHelpers(completionModel, actionModel, trackerService);

    // process.argv structure: [node, script, command, userId, value]
    // Example: node achievement-test-helpers.ts streak 507f1f77bcf86cd799439011 7
    const command = process.argv[2];
    const userId = process.argv[3];
    const value = process.argv[4];

    if (!userId) {
        console.log('❌ Please provide a user ID');
        console.log('\nUsage:');
        console.log('  ts-node scripts/achievement-test-helpers.ts streak <userId> <days>');
        console.log('  ts-node scripts/achievement-test-helpers.ts goals <userId> <count>');
        console.log('  ts-node scripts/achievement-test-helpers.ts clear <userId>');
        console.log('  ts-node scripts/achievement-test-helpers.ts check <userId>');
        console.log('\nOr with npm:');
        console.log('  npm run test:achievements:streak <userId> <days>');
        console.log('  npm run test:achievements:goals <userId> <count>');
        console.log('  npm run test:achievements:clear <userId>');
        console.log('  npm run test:achievements:check <userId>');
        process.exit(1);
    }

    console.log(`Command: ${command}`);
    console.log(`User ID: ${userId}`);
    if (value) console.log(`Value: ${value}`);

    try {
        switch (command) {
            case 'streak':
                const days = value ? parseInt(value) : 7;
                console.log(`\nCreating ${days} day streak for user ${userId}...`);
                await helpers.createConsecutiveDays(userId, days);
                break;

            case 'goals':
                const count = value ? parseInt(value) : 10;
                console.log(`\nSimulating ${count} goal completions for user ${userId}...`);
                await helpers.simulateGoalCompletions(userId, count);
                break;

            case 'clear':
                console.log(`\nClearing all completions for user ${userId}...`);
                await helpers.clearCompletions(userId);
                break;

            case 'check':
                console.log(`\nChecking streak for user ${userId}...`);
                await helpers.getCurrentStreak(userId);
                break;

            default:
                console.log('❌ Unknown command:', command);
                console.log('Available commands: streak, goals, clear, check');
        }
    } catch (error) {
        console.log('❌ Error:', error);
    } finally {
        await app.close();
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.log(error);
        process.exit(1);
    });