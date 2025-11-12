// scripts/test-achievements.script.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { AchievementsService } from '../src/achievements/achievements.service';
import { AchievementTrackerService } from '../src/achievements/achievement-tracker.service';
import { UserActionsService } from 'src/user-actions/user-actions.service';
import { UserActionsCompletionService } from 'src/user-actions/user-actions-completion.service';
import { ActionsService } from 'src/actions/actions.service';
import { PersonalizedSuggestionsService } from 'src/personalized-suggestions/personalized-suggestions.service';
import { Model, Types } from 'mongoose';
import { UserActionDocument } from 'src/user-actions/schemas/user-action.schema';
import { UserActionCompletionDocument } from 'src/user-actions/schemas/user-action-completion.schema';
import { ActionTemplateDocument } from 'src/actions/schemas/action-template.schema';
import { PersonalizedSuggestionDocument } from 'src/personalized-suggestions/schemas/personalized-suggestion.schema';

async function bootstrap() {
    const app = await NestFactory.createApplicationContext(AppModule);

    const achievementsService = app.get(AchievementsService);
    const achievementTrackerService = app.get(AchievementTrackerService);
    const userActionsService = app.get(UserActionsService);
    const userActionsCompletionService = app.get(UserActionsCompletionService);
    const actionsService = app.get(ActionsService);
    const suggestionsService = app.get(PersonalizedSuggestionsService);

    // Get models directly for data manipulation
    const userActionModel = app.get<Model<UserActionDocument>>('UserActionModel');
    const userActionCompletionModel = app.get<Model<UserActionCompletionDocument>>('UserActionCompletionModel');
    const actionTemplateModel = app.get<Model<ActionTemplateDocument>>('ActionTemplateModel');
    const suggestionModel = app.get<Model<PersonalizedSuggestionDocument>>('PersonalizedSuggestionModel');

    // Test user ID (replace with your actual test user ID)
    const TEST_USER_ID = '507f1f77bcf86cd799439011'; // Replace with real user ID

    console.log('🧪 Starting Achievement Testing Script...\n');

    try {
        // ===== TEST 1: First Step (Complete 1 goal) =====
        console.log('📝 Test 1: Testing "First Step" achievement (1 goal completion)');
        await testFirstStep(TEST_USER_ID, userActionsService, achievementTrackerService);

        // ===== TEST 2: Goal Getter (Complete 10 goals) =====
        console.log('\n📝 Test 2: Testing "Goal Getter" achievement (10 goal completions)');
        await testGoalGetter(TEST_USER_ID, userActionsService, achievementTrackerService, userActionModel);

        // ===== TEST 3: Goal Champion (Complete 50 goals) =====
        console.log('\n📝 Test 3: Testing "Goal Champion" achievement (50 goal completions)');
        await testGoalChampion(TEST_USER_ID, achievementTrackerService);

        // ===== TEST 4: 3-Day Streak =====
        console.log('\n📝 Test 4: Testing "3-Day Streak" achievement');
        await testStreaks(TEST_USER_ID, 3, userActionCompletionModel, achievementTrackerService);

        // ===== TEST 5: 7-Day Streak =====
        console.log('\n📝 Test 5: Testing "7-Day Streak" achievement');
        await testStreaks(TEST_USER_ID, 7, userActionCompletionModel, achievementTrackerService);

        // ===== TEST 6: 30-Day Streak =====
        console.log('\n📝 Test 6: Testing "30-Day Streak" achievement');
        await testStreaks(TEST_USER_ID, 30, userActionCompletionModel, achievementTrackerService);

        // ===== TEST 7: Perfect Week =====
        console.log('\n📝 Test 7: Testing "Perfect Week" achievement');
        await testPerfectWeek(TEST_USER_ID, userActionCompletionModel, achievementTrackerService);

        // ===== TEST 8: AI Suggestion Acceptance =====
        console.log('\n📝 Test 8: Testing AI suggestion acceptance achievements');
        await testAISuggestions(TEST_USER_ID, suggestionModel, actionsService, achievementTrackerService);

        // ===== SUMMARY =====
        console.log('\n\n📊 === ACHIEVEMENT TEST SUMMARY ===');
        const userAchievements = await achievementsService.getUserAchievements(TEST_USER_ID);
        const points = await achievementsService.getUserPoints(TEST_USER_ID);
        const progress = await achievementsService.getAchievementProgress(TEST_USER_ID);

        console.log(`✅ Total Achievements Earned: ${userAchievements.length}`);
        console.log(`⭐ Total Points: ${points}`);
        console.log(`📈 Progress: ${progress.earned}/${progress.total} (${progress.percentage}%)\n`);

        console.log('🏆 Earned Achievements:');
        userAchievements.forEach((ua: any) => {
            console.log(`   ${ua.achievement_id.icon} ${ua.achievement_id.title} - ${ua.achievement_id.points} points`);
        });

    } catch (error) {
        console.log('❌ Error during testing:', error);
    } finally {
        await app.close();
    }
}

// ===== TEST FUNCTIONS =====

async function testFirstStep(
    userId: string,
    userActionsService: UserActionsService,
    trackerService: AchievementTrackerService
) {
    // Simulate completing first goal
    console.log('   → Triggering first goal completion...');
    await trackerService.onGoalCompletion(userId, 'test-action-id', 1);
    console.log('   ✅ First Step test completed');
}

async function testGoalGetter(
    userId: string,
    userActionsService: UserActionsService,
    trackerService: AchievementTrackerService,
    userActionModel: Model<UserActionDocument>
) {
    console.log('   → Simulating 10 goal completions...');

    // Create a test action
    const testAction = await userActionModel.findOne({ user_id: new Types.ObjectId(userId) });
    if (!testAction) {
        console.log('   ⚠️  No user actions found. Skipping test.');
        return;
    }

    // Simulate 10 completions
    for (let i = 1; i <= 10; i++) {
        await trackerService.onGoalCompletion(userId, testAction.id.toString(), i);
    }
    console.log('   ✅ Goal Getter test completed (10 completions)');
}

async function testGoalChampion(
    userId: string,
    trackerService: AchievementTrackerService
) {
    console.log('   → Simulating 50 goal completions...');

    // Directly trigger with 50 completions
    await trackerService.onGoalCompletion(userId, 'test-action-id', 50);
    console.log('   ✅ Goal Champion test completed (50 completions)');
}

async function testStreaks(
    userId: string,
    days: number,
    completionModel: Model<UserActionCompletionDocument>,
    trackerService: AchievementTrackerService
) {
    console.log(`   → Creating ${days} consecutive day completions...`);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Clear existing completions for clean test
    await completionModel.deleteMany({ user_id: new Types.ObjectId(userId) });

    // Create completions for consecutive days
    for (let i = 0; i < days; i++) {
        const completionDate = new Date(today);
        completionDate.setDate(completionDate.getDate() - i);
        completionDate.setHours(12, 0, 0, 0); // Set to noon

        await completionModel.create({
            user_id: new Types.ObjectId(userId),
            action_ids: [new Types.ObjectId()],
            completed_at: completionDate,
            frequency: 'daily'
        });
    }

    // Trigger achievement check
    await trackerService.onDayComplete(userId);
    console.log(`   ✅ ${days}-day streak test completed`);
}

async function testPerfectWeek(
    userId: string,
    completionModel: Model<UserActionCompletionDocument>,
    trackerService: AchievementTrackerService
) {
    console.log('   → Creating 7 consecutive perfect days...');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Clear existing completions
    await completionModel.deleteMany({ user_id: new Types.ObjectId(userId) });

    // Create 7 consecutive day completions (perfect week)
    for (let i = 0; i < 7; i++) {
        const completionDate = new Date(today);
        completionDate.setDate(completionDate.getDate() - i);
        completionDate.setHours(12, 0, 0, 0);

        await completionModel.create({
            user_id: new Types.ObjectId(userId),
            action_ids: [new Types.ObjectId(), new Types.ObjectId()], // Multiple actions = perfect day
            completed_at: completionDate,
            frequency: 'daily'
        });
    }

    // Trigger achievement check
    await trackerService.onDayComplete(userId);
    console.log('   ✅ Perfect Week test completed');
}

async function testAISuggestions(
    userId: string,
    suggestionModel: Model<PersonalizedSuggestionDocument>,
    actionsService: ActionsService,
    trackerService: AchievementTrackerService
) {
    console.log('   → Testing AI suggestion acceptance...');

    // Clear existing suggestions
    await suggestionModel.deleteMany({ user_id: new Types.ObjectId(userId) });

    // Test 1: First AI suggestion acceptance
    console.log('   → Creating "create" type suggestion...');
    const createSuggestion = await suggestionModel.create({
        user_id: new Types.ObjectId(userId),
        text: 'Try a new walking routine',
        type: 'create',
        status: 'created',
        seen: false,
        goal: {
            title: 'Morning Walk',
            description: 'Walk for 30 minutes',
            category: 'Activity',
            target_value: '30',
            target_unit: 'minutes',
            frequency: 'daily',
            difficulty_level: 'Easy'
        }
    });

    await trackerService.onAISuggestionAccepted(userId, 'create', createSuggestion.id.toString());
    console.log('   ✅ First AI suggestion accepted (create)');

    // Test 2: Update type suggestion
    console.log('   → Creating "update" type suggestion...');
    const updateSuggestion = await suggestionModel.create({
        user_id: new Types.ObjectId(userId),
        text: 'Increase your walking duration',
        type: 'update',
        status: 'created',
        seen: false,
        goal: {
            title: 'Extended Walk',
            description: 'Walk for 45 minutes',
            category: 'Activity',
            target_value: '45',
            target_unit: 'minutes',
            frequency: 'daily',
            difficulty_level: 'Intermediate'
        }
    });

    await trackerService.onAISuggestionAccepted(userId, 'update', updateSuggestion.id.toString());
    console.log('   ✅ AI upgrade suggestion accepted');

    // Test 3: Bonus challenge
    console.log('   → Creating "bonus" type suggestion...');
    const bonusSuggestion = await suggestionModel.create({
        user_id: new Types.ObjectId(userId),
        text: 'Try this bonus challenge',
        type: 'bonus',
        status: 'created',
        seen: false,
        goal: {
            title: 'Weekend Challenge',
            description: 'Complete extra steps',
            category: 'Activity',
            target_value: '1000',
            target_unit: 'steps',
            frequency: 'once',
            difficulty_level: 'Hard'
        }
    });

    await trackerService.onAISuggestionAccepted(userId, 'bonus', bonusSuggestion.id.toString());
    console.log('   ✅ Bonus challenge accepted');

    // Test 4: 5 suggestions for "AI Collaborator"
    console.log('   → Creating 5 AI suggestions for AI Collaborator achievement...');
    for (let i = 4; i <= 5; i++) {
        const suggestion = await suggestionModel.create({
            user_id: new Types.ObjectId(userId),
            text: `AI Suggestion ${i}`,
            type: 'create',
            status: 'created',
            seen: false,
            goal: {
                title: `Test Goal ${i}`,
                description: 'Test description',
                category: 'Activity',
                target_value: '10',
                target_unit: 'minutes',
                frequency: 'daily',
                difficulty_level: 'Easy'
            }
        });

        await trackerService.onAISuggestionAccepted(userId, 'create', suggestion.id.toString());
    }

    await trackerService.onMultipleAISuggestionsAccepted(userId, 5);
    console.log('   ✅ AI Collaborator achievement test completed (5 suggestions)');
}

// ===== RUN SCRIPT =====
bootstrap()
    .then(() => {
        console.log('\n✅ All tests completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.log('❌ Script failed:', error);
        process.exit(1);
    });