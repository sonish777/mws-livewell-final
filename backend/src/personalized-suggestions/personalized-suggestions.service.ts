import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PersonalizedSuggestion,
  PersonalizedSuggestionDocument,
} from './schemas/personalized-suggestion.schema';
import { UpdateSuggestionStatusDto } from './dto/update-status.dto';
import axios from 'axios';
import { UserActionsCompletionService } from 'src/user-actions/user-actions-completion.service';
import dayjs from 'dayjs';
import { UserActionsService } from 'src/user-actions/user-actions.service';
import { ActionsService } from 'src/actions/actions.service';
import { ActionTemplateDocument } from 'src/actions/schemas/action-template.schema';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { UsersService } from 'src/users/users.service';
import { AchievementTrackerService } from 'src/achievements/achievement-tracker.service';
import { InteractionLogsService } from 'src/interaction-logs/interaction-logs.service';

export interface AISuggestionPayload {
  userId: string;
  lastCompletedAction?: {
    action_template_id: string;
    title: string;
    description: string;
    category: string;
    target_value: string;
    target_unit: string;
    frequency: string;
    difficulty_level: string;
    completedAt: string;
  } | null;
  missedActions?: Array<{
    action_template_id: string;
    title: string;
    description: string;
    frequency: string;
    difficulty_level: string;
    dueDate: string;
  }>;
  untouchedActions?: Array<{
    action_template_id: string;
    title: string;
    description: string;
    frequency: string;
    difficulty_level: string;
    dueDate: string;
  }>;
  context: {
    timeSinceLastActionMinutes?: number | null;
    streakDays?: number | null;
    location?: { lat: number; lng: number } | null;
  };
}

export interface AISuggestionResponse {
  text: string;
  type: 'update' | 'create' | 'encourage' | 'bonus';
  goal?: {
    action_template_id?: string;
    title?: string;
    description?: string;
    category?: string;
    target_value?: string;
    target_unit?: string;
    frequency?: string;
    difficulty_level?:
    | 'Beginner'
    | 'Easy'
    | 'Intermediate'
    | 'Hard'
    | 'Advanced';
    next_due_date?: string; // ISO date string
  };
}

@Injectable()
export class PersonalizedSuggestionsService {
  private readonly logger = new Logger(PersonalizedSuggestionsService.name);

  constructor(
    @InjectModel(PersonalizedSuggestion.name)
    private suggestionModel: Model<PersonalizedSuggestionDocument>,
    private readonly userActionService: UserActionsService,
    private readonly userActionCompletionService: UserActionsCompletionService,
    private readonly actionService: ActionsService,
    @InjectQueue('notifications') private notificationsQueue: Queue,
    private readonly userService: UsersService,
    private readonly achievementTrackerService: AchievementTrackerService,
    private readonly interactionLogsService: InteractionLogsService,
  ) { }

  async findByUser(userId: string): Promise<PersonalizedSuggestion[]> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return this.suggestionModel
      .find({
        user_id: userId,
        createdAt: { $gte: startOfDay, $lte: endOfDay },
        status: { $in: ['created'] }, // only show pending suggestions
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  async updateStatus(
    id: string,
    dto: UpdateSuggestionStatusDto,
  ): Promise<PersonalizedSuggestion> {
    const suggestion = await this.suggestionModel
      .findById(id)
      .populate('goal.action_template_id')
      .exec();

    if (!suggestion) {
      throw new NotFoundException('Suggestion not found');
    }

    // Update status + seen
    suggestion.status = dto.status;
    suggestion.seen = true;
    await suggestion.save();

    // Only apply if user accepts
    if (dto.status === 'accepted') {
      await this.applySuggestion(suggestion);
      const acceptedCount = await this.suggestionModel.countDocuments({
        user_id: suggestion.user_id,
        status: 'accepted',
      });

      if (acceptedCount === 5) {
        await this.achievementTrackerService.onMultipleAISuggestionsAccepted(
          suggestion.user_id,
          5,
        );
      }
    }

    return suggestion;
  }

  private async applySuggestion(suggestion: PersonalizedSuggestionDocument) {
    const { user_id, type, goal } = suggestion;
    if (!goal) return;
    switch (type) {
      case 'create': {
        // 1. Create ActionTemplate
        const [template] = await this.actionService.createTemplates([
          {
            title: goal.title,
            description: goal.description,
            category: goal.category,
            target_value: goal.target_value,
            target_unit: goal.target_unit,
            difficulty_level: goal.difficulty_level,
            frequency: goal.frequency,
          },
        ]);

        // 2. Create UserAction linked to this new template
        await this.userActionService.createFromTemplate(
          user_id,
          template as ActionTemplateDocument,
        );

        await this.achievementTrackerService.onAISuggestionAccepted(
          user_id,
          'create',
          suggestion.id.toString(),
        );
        break;
      }

      case 'update': {
        if (!goal.action_template_id) return;
        // Update existing template itself
        await this.actionService.updateTemplate(goal.action_template_id, {
          title: goal.title,
          description: goal.description,
          category: goal.category,
          target_value: goal.target_value,
          target_unit: goal.target_unit,
        });

        // Optionally also sync user’s active action
        await this.userActionService.updateUserAction(
          user_id,
          (goal.action_template_id as any)?._id,
          {
            frequency: goal.frequency,
            next_due_date: goal.next_due_date,
            total: Number(goal.target_value),
          },
        );

        await this.achievementTrackerService.onAISuggestionAccepted(
          user_id,
          'update',
          suggestion.id.toString(),
        );
        break;
      }

      case 'encourage':
        // Encouragement has no DB side effect
        break;

      case 'bonus': {
        const [template] = await this.actionService.createTemplates([
          {
            title: goal.title,
            description: goal.description,
            category: goal.category,
            target_value: goal.target_value,
            target_unit: goal.target_unit,
            difficulty_level: goal.difficulty_level,
            frequency: 'once',
            is_bonus: true,
          },
        ]);

        await this.userActionService.createFromTemplate(
          user_id,
          template as ActionTemplateDocument,
        );

        await this.achievementTrackerService.onAISuggestionAccepted(
          user_id,
          'bonus',
          suggestion.id.toString(),
        );
        break;
      }

      default:
        break;
    }
  }

  async markSeen(id: string): Promise<PersonalizedSuggestion> {
    const suggestion = await this.suggestionModel.findByIdAndUpdate(
      id,
      { seen: true },
      { new: true },
    );

    if (!suggestion) {
      throw new NotFoundException('Suggestion not found');
    }
    return suggestion;
  }

  async createPersonalizedSuggestions() {
    const userIds = await this.userActionService.getUsersWithActions();
    const startOfToday = dayjs().startOf('day').toDate();

    for (const userId of userIds) {
      try {
        const user = await this.userService.findById(userId);
        if (!user) continue;
        await this.suggestionModel.updateMany(
          {
            user_id: new Types.ObjectId(userId),
            createdAt: { $lt: startOfToday },
            status: { $in: ['created', 'seen'] },
          },
          { $set: { status: 'obsolete' } },
        );

        const todaysSuggestions = await this.suggestionModel.find({
          user_id: new Types.ObjectId(userId),
          createdAt: { $gte: startOfToday },
          // status: 'created',
        });

        if (todaysSuggestions.length >= 3) {
          this.logger.log(
            `User ${userId} already has 3 suggestions today. Skipping.`,
          );
          continue;
        }

        const payload = await this.generatePayloadForUser(userId.toString());
        console.log('Payload for AI', payload);
        if (!payload) continue;

        const suggestion = await this.fetchSuggestions(payload);
        if (!suggestion) continue;

        const existingTypes = todaysSuggestions.map((s) => s.type);

        // Only create if the AI suggestion’s type is in typesToCreate and not already created
        if (!existingTypes.includes(suggestion.type)) {
          const suggestionDoc = {
            user_id: new Types.ObjectId(userId),
            text: suggestion?.text,
            type: suggestion?.type,
            goal: suggestion?.goal
              ? {
                action_template_id:
                  suggestion?.type === 'update' ||
                    suggestion?.type === 'encourage'
                    ? new Types.ObjectId(
                      payload?.lastCompletedAction?.action_template_id,
                    ) // reuse existing template id for update
                    : new Types.ObjectId(), // generate new ObjectId for create
                title: suggestion?.goal.title,
                description: suggestion?.goal.description,
                category: suggestion?.goal.category,
                target_value: suggestion?.goal.target_value,
                target_unit: suggestion?.goal.target_unit,
                frequency: suggestion?.goal.frequency,
                difficulty_level: suggestion?.goal.difficulty_level,
                next_due_date: suggestion?.goal.next_due_date,
              }
              : null,
            status: 'created',
            seen: false,
          };

          const newSuggestion =
            await this.suggestionModel.insertOne(suggestionDoc);
          if (user?.fcmToken) {
            await this.notificationsQueue.add('send-reminder', {
              userId,
              fcmToken: user.fcmToken,
              title: 'New Suggestion',
              message: suggestionDoc.text,
              suggestionId: newSuggestion._id,
            });
          }
          this.logger.log(
            `Created suggestion of type ${suggestion.type} for user ${userId}`,
          );
        } else {
          this.logger.log(
            `Skipping suggestion of type ${suggestion.type} for user ${userId} (already exists today)`,
          );
        }
      } catch (err) {
        this.logger.error(
          `Error processing user ${userId}: ${err.message || err}`,
        );
      }
    }
  }

  async fetchSuggestions(
    payload: AISuggestionPayload,
  ): Promise<AISuggestionResponse> {
    const AI_FETCH_SUGGESTION_URL =
      process.env.AI_SERVER_BASE_URL + '/notifications/nextaction';
    try {
      const response = await axios.post(AI_FETCH_SUGGESTION_URL, payload);

      if (response?.data) return response.data;

      throw new Error('Invalid AI response');
    } catch (error) {
      console.warn(
        '[AI SUGGESTION] API failed, returning static suggestions:',
        error.message,
      );

      // For dev purposes, use lastCompletedAction from payload if exists
      const lastAction = payload.lastCompletedAction;

      const staticSuggestions: AISuggestionResponse[] = [
        // Encourage example
        {
          text: `Don’t forget your hydration!`,
          type: 'encourage',
          goal: {
            action_template_id: lastAction?.action_template_id,
            title: lastAction?.title,
            description:
              'Remember to drink water regularly throughout the day.',
            category: lastAction?.category,
            target_value: lastAction?.target_value,
            target_unit: lastAction?.target_unit,
            frequency: lastAction?.frequency,
            difficulty_level: lastAction?.difficulty_level as any,
            next_due_date: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          },
        },

        // Create example (new goal)
        {
          text: 'Try a short indoor stretch now?',
          type: 'create',
          goal: {
            action_template_id: new Types.ObjectId().toHexString(),
            title: 'Short Indoor Stretch',
            description: 'Stretch for 5 minutes inside your home.',
            category: 'Activity',
            target_value: '5',
            target_unit: 'minutes',
            frequency: 'daily',
            difficulty_level: 'Easy',
            next_due_date: new Date(
              Date.now() + 2 * 60 * 60 * 1000,
            ).toISOString(),
          },
        },
      ]; // remove null if lastAction was null

      if (lastAction) {
        staticSuggestions.push({
          text: 'Great job! Do you want to try a 45-min walk now?',
          type: 'update',
          goal: {
            action_template_id: lastAction.action_template_id,
            title: lastAction.title,
            description:
              'Walk at a comfortable pace for 45 minutes inside your home.',
            category: lastAction.category,
            target_value: '45',
            target_unit: lastAction.target_unit,
            frequency: lastAction.frequency,
            difficulty_level: lastAction.difficulty_level as any,
            next_due_date: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour later
          },
        });
      }
      // Randomly pick 1–2 suggestions
      const count = Math.floor(Math.random() * 2) + 1; // 1 or 2
      const shuffled = staticSuggestions.sort(() => 0.5 - Math.random());
      return shuffled[Math.floor(Math.random() * count)];
    }
  }

  private async generatePayloadForUser(
    userId: string,
  ): Promise<AISuggestionPayload> {
    const now = new Date();

    // --- Last completed action ---
    const lastCompletedActionDoc =
      await this.userActionService.getLastCompletedAction(userId);

    const lastCompletedAction = lastCompletedActionDoc.length
      ? {
        action_template_id:
          lastCompletedActionDoc[0].action_template_id._id.toString(),
        title: lastCompletedActionDoc[0].action_template_id.title,
        description: lastCompletedActionDoc[0].action_template_id.description,
        category: lastCompletedActionDoc[0].action_template_id.category,
        target_value:
          lastCompletedActionDoc[0].action_template_id.target_value,
        target_unit: lastCompletedActionDoc[0].action_template_id.target_unit,
        frequency:
          lastCompletedActionDoc[0].frequency ||
          lastCompletedActionDoc[0].action_template_id.frequency,
        difficulty_level:
          lastCompletedActionDoc[0].action_template_id.difficulty_level,
        completedAt:
          lastCompletedActionDoc[0].last_done_at?.toISOString() ||
          new Date().toISOString(),
      }
      : null;

    // --- Missed actions for today ---
    const startOfToday = dayjs().startOf('day').toDate();
    const endOfToday = dayjs().endOf('day').toDate();

    const userActions = await this.userActionService.getUserActions(userId);

    const todaysLogs = await this.interactionLogsService.getLogsByDateRange(
      userId,
      startOfToday,
      endOfToday,
      ['action_progress', 'action_completed']
    );

    const touchedActionIds = new Set(
      todaysLogs.map(log => log.ref_id?.toString())
    );

    const missedActions: any[] = [];
    const pendingActions: any[] = [];

    userActions.forEach((action) => {
      const nextDue = action.next_due_date
        ? new Date(action.next_due_date)
        : null;

      // Check if action is due today (or overdue)
      const isDueToday = nextDue && nextDue <= endOfToday;

      if (!isDueToday) return; // Skip actions not due today

      const actionId = action._id.toString();
      const actionData = {
        action_template_id: action.action_template_id._id.toString(),
        title: action.action_template_id.title,
        description: action.action_template_id.description,
        category: action.action_template_id.category,
        target_value: action.action_template_id.target_value,
        target_unit: action.action_template_id.target_unit,
        frequency: action.frequency || action.action_template_id.frequency,
        difficulty_level: action.action_template_id.difficulty_level,
        dueDate: action.next_due_date.toISOString(),
        progress: action.progress,
        total: action.total,
      };

      // Check if the action was touched today
      if (touchedActionIds.has(actionId)) {
        // Has activity today but not fully completed - MISSED (in progress)
        if (action.progress < action.total) {
          missedActions.push(actionData);
        }
        // If progress === total, it's completed, so we don't include it
      } else {
        // No activity today at all - PENDING (untouched)
        pendingActions.push(actionData);
      }
    });

    // const missedActions = userActions
    //   .filter((action) => {
    //     const nextDue = action.next_due_date
    //       ? new Date(action.next_due_date)
    //       : null;
    //     const lastDone = action.last_done_at
    //       ? new Date(action.last_done_at)
    //       : null;

    //     return (
    //       nextDue &&
    //       nextDue >= startOfToday &&
    //       nextDue <= endOfToday &&
    //       (!lastDone || lastDone < startOfToday)
    //     );
    //   })
    //   .map((action) => ({
    //     action_template_id: action.action_template_id._id.toString(),
    //     title: action.action_template_id.title,
    //     description: action.action_template_id.description,
    //     category: action.action_template_id.category,
    //     target_value: action.action_template_id.target_value,
    //     target_unit: action.action_template_id.target_unit,
    //     frequency: action.frequency || action.action_template_id.frequency,
    //     difficulty_level: action.action_template_id.difficulty_level,
    //     dueDate: action.next_due_date.toISOString(),
    //   }));

    // --- Daily streak ---
    const dailyStreak =
      await this.userActionCompletionService.getGoalStreak(userId);

    // --- Time since last action ---
    const lastDoneAt = lastCompletedAction?.completedAt;
    const timeSinceLastActionMinutes = lastDoneAt
      ? Math.floor(
        (now.getTime() - new Date(lastDoneAt).getTime()) / (1000 * 60),
      )
      : null;

    // --- Final payload ---
    return {
      userId,
      lastCompletedAction,
      missedActions, // started by not completed
      untouchedActions: pendingActions, // un touched ones
      context: {
        timeSinceLastActionMinutes,
        streakDays: dailyStreak?.dailyStreak,
        location: null, // optionally populate if available
      },
    };
  }
}
