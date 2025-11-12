// src/user-actions/user-actions.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserAction, UserActionDocument } from './schemas/user-action.schema';
import {
  UserSuggestedAction,
  UserSuggestedActionDocument,
} from '../actions/schemas/user-suggested-action.schema';
import { ActionTemplateDocument } from '../actions/schemas/action-template.schema';
import { InteractionLogsService } from 'src/interaction-logs/interaction-logs.service';
import { UserActionsCompletionService } from './user-actions-completion.service';
import { AchievementTrackerService } from 'src/achievements/achievement-tracker.service';

@Injectable()
export class UserActionsService {
  constructor(
    @InjectModel(UserAction.name)
    private readonly userActionModel: Model<UserActionDocument>,

    @InjectModel(UserSuggestedAction.name)
    private readonly userSuggestedActionModel: Model<UserSuggestedActionDocument>,

    private readonly interactionLogsService: InteractionLogsService,
    private readonly userActionsCompletionService: UserActionsCompletionService,
    private readonly achievementTrackerService: AchievementTrackerService,
  ) {}

  // In UserActionsService

  async countCustomGoals(userId: string): Promise<number> {
    // Get all user actions
    const userActions = await this.userActionModel
      .find({ user_id: new Types.ObjectId(userId) })
      .populate<{ action_template_id: ActionTemplateDocument }>(
        'action_template_id',
      )
      .lean();

    // Count only custom goals
    const customCount = userActions.filter(
      (action) => action.action_template_id?.is_custom === true,
    ).length;

    return customCount;
  }

  /** Create UserActions from selected UserSuggestedActions */
  async createFromSelectedSuggestions(userId: string) {
    const selectedSuggestions = await this.userSuggestedActionModel
      .find({ user_id: new Types.ObjectId(userId), selected: true })
      .populate<{
        action_template_id: ActionTemplateDocument;
      }>('action_template_id')
      .lean();

    if (!selectedSuggestions.length) return [];

    const existingActions = await this.userActionModel
      .find({ user_id: new Types.ObjectId(userId) })
      .lean();

    const existingTemplateIds = new Set(
      existingActions.map((a) => a.action_template_id.toString()),
    );

    const newSuggestions = selectedSuggestions.filter(
      (s) => !existingTemplateIds.has(s.action_template_id._id.toString()),
    );

    if (newSuggestions.length > 0) {
      const userActions = newSuggestions.map((s) => ({
        // ← Changed here!
        user_id: new Types.ObjectId(userId),
        action_template_id: s.action_template_id._id,
        status: 'pending',
        progress: 0,
        total: s.action_template_id.target_value
          ? Number(s.action_template_id.target_value)
          : 1,
        frequency: s.action_template_id.frequency || 'Daily',
        selected_at: new Date(),
        next_due_date: new Date(),
      }));

      await this.userActionModel.insertMany(userActions);
    }

    const populatedActions = await this.userActionModel
      .find({ user_id: userId })
      .populate<{
        action_template_id: ActionTemplateDocument;
      }>('action_template_id')
      .lean();

    return populatedActions.map((a) => ({
      ...a.action_template_id,
      status: a.status,
      progress: a.progress,
      total: a.total,
      next_due_date: a.next_due_date,
    }));
  }

  async getAllUserActions(userId: string) {
    const now = new Date();

    const actions = await this.userActionModel
      .find({ user_id: new Types.ObjectId(userId) })
      .populate<{ action_template_id: ActionTemplateDocument }>(
        'action_template_id',
      )
      .lean();

    return actions.map((a) => {
      const dueDate = a.next_due_date ? new Date(a.next_due_date) : null;

      const is_done = !dueDate || now < dueDate; // still in current cycle

      return {
        id: a._id,
        title: a.action_template_id.title,
        description: a.action_template_id.description,
        category: a.action_template_id.category,
        target_value: a.action_template_id.target_value,
        target_unit: a.action_template_id.target_unit,
        frequency: a.frequency || a.action_template_id.frequency,
        progress: a.progress,
        total: a.total,
        next_due_date: a.next_due_date,
        is_done,
      };
    });
  }

  // src/user-actions/user-actions.service.ts

  async completeAction(actionId: string, userId: string) {
    const action = await this.userActionModel
      .findOne({
        _id: new Types.ObjectId(actionId),
        user_id: new Types.ObjectId(userId),
      })
      .populate<{ action_template_id: ActionTemplateDocument }>(
        'action_template_id',
      );

    if (!action) throw new NotFoundException('Action not found');

    const now = new Date();

    // Update last done time
    action.last_done_at = now;

    // INCREMENT COMPLETION COUNT
    action.completion_count += 1;

    // Calculate next due date based on frequency
    switch (action.frequency?.toLowerCase()) {
      case 'daily':
        action.next_due_date = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'weekly':
        action.next_due_date = new Date(
          now.getTime() + 7 * 24 * 60 * 60 * 1000,
        );
        break;
      case 'monthly':
        action.next_due_date = new Date(
          new Date(now).setMonth(now.getMonth() + 1),
        );
        break;
      default:
        // fallback to daily if no frequency
        action.next_due_date = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    }

    // Reset progress for the new cycle
    action.progress = 0;
    action.status = 'pending';

    await action.save();

    const metadata = {
      _id: action._id,
      title: action.action_template_id.title,
      description: action.action_template_id.description,
      category: action.action_template_id.category,
      target_value: action.action_template_id.target_value,
      target_unit: action.action_template_id.target_unit,
      frequency: action.frequency || action.action_template_id.frequency,
      next_due_date: action.next_due_date,
    };
    this.interactionLogsService.addLog({
      user_id: userId,
      type: 'action_completed',
      ref_id: action.id,
      ref_name: 'UserAction',
      metadata,
    });

    await this.achievementTrackerService.onGoalCompletion(
      userId,
      action.id.toString(),
      action.completion_count,
    );

    return {
      message: 'Action completed and rescheduled',
      action_id: action._id,
      next_due_date: action.next_due_date,
    };
  }

  async updateProgress(actionId: string, userId: string, increment: number) {
    const action = await this.userActionModel
      .findOne({
        _id: actionId,
        user_id: userId,
      })
      .populate<{ action_template_id: ActionTemplateDocument }>(
        'action_template_id',
      );

    if (!action) throw new NotFoundException('Action not found');

    const now = new Date();

    // Check if the action is already completed for this cycle
    if (
      action.progress >= action.total &&
      action.next_due_date &&
      action.next_due_date > now
    ) {
      return {
        id: action._id,
        progress: action.progress,
        total: action.total,
        next_due_date: action.next_due_date,
        is_done: true,
        message: 'Action already completed for this cycle',
      };
    }

    // Increment progress
    // action.progress += increment;
    const progress = Math.min(action.progress + increment, action.total);
    action.progress = progress;
    // Cap progress at total
    if (action.progress >= action.total) {
      action.progress = action.total;
      action.completion_count += 1;
      // Calculate next due date based on frequency
      switch ((action.frequency || '').toLowerCase()) {
        case 'daily':
          action.next_due_date = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          break;
        case 'weekly':
          action.next_due_date = new Date(
            now.getTime() + 7 * 24 * 60 * 60 * 1000,
          );
          break;
        case 'monthly':
          action.next_due_date = new Date(
            new Date(now).setMonth(now.getMonth() + 1),
          );
          break;
        default:
          action.next_due_date = new Date(now.getTime() + 24 * 60 * 60 * 1000);

          action.progress = 0;
      }

      await this.achievementTrackerService.onGoalCompletion(
        userId,
        action.id.toString(),
        action.completion_count, // PASS THE COUNT
      );
    }

    const metadata = {
      _id: action._id,
      title: action.action_template_id.title,
      description: action.action_template_id.description,
      category: action.action_template_id.category,
      target_value: action.action_template_id.target_value,
      target_unit: action.action_template_id.target_unit,
      frequency: action.frequency || action.action_template_id.frequency,
      progress: progress,
      total: action.total,
      next_due_date: action.next_due_date,
    };

    this.interactionLogsService.addLog({
      user_id: userId,
      type: 'action_progress',
      ref_id: action.id,
      ref_name: 'UserAction',
      metadata,
    });

    await action.save();

    const dueDate = action.next_due_date
      ? new Date(action.next_due_date)
      : null;
    const is_done = !dueDate || now < dueDate;

    return {
      id: action._id,
      progress: action.progress,
      total: action.total,
      next_due_date: action.next_due_date,
      is_done: is_done,
    };
  }

  async completeGoalIfEligible(userId: string) {
    const actions = await this.userActionModel.find({ user_id: userId }).lean();

    const now = new Date();
    let allDone = true;
    let frequency = 'daily'; // default

    for (const action of actions) {
      if (action.frequency?.toLowerCase() === 'daily') {
        const dueDate = action.next_due_date
          ? new Date(action.next_due_date)
          : null;
        if (!dueDate || now >= dueDate) {
          allDone = false;
          break;
        }
        frequency = 'daily';
      } else if (action.frequency?.toLowerCase() === 'weekly') {
        // Use next_due_date to check if weekly action is done
        const dueDate = action.next_due_date
          ? new Date(action.next_due_date)
          : null;
        if (!dueDate || now >= dueDate) {
          allDone = false;
          break;
        }
        frequency = 'weekly';
      }
    }

    if (!allDone)
      return { message: 'Not all actions completed for current cycle' };

    // Save completion record
    return this.userActionsCompletionService.completeGoal(
      userId,
      actions,
      frequency,
    );
  }

  async createFromTemplate(userId: string, template: ActionTemplateDocument) {
    const userAction = new this.userActionModel({
      user_id: new Types.ObjectId(userId),
      action_template_id: template._id,
      status: 'pending',
      progress: 0,
      total: template.target_value ? Number(template.target_value) : 1,
      frequency: template.frequency || 'Daily',
      selected_at: new Date(),
      next_due_date: new Date(),
    });

    await userAction.save();

    return userAction;
  }

  async getUsersWithActions() {
    const userIds = await this.userActionModel.distinct('user_id');
    return userIds;
  }

  async getLastCompletedAction(userId: string) {
    return this.userActionModel
      .find({ user_id: new Types.ObjectId(userId) })
      .sort({ last_done_at: -1 })
      .limit(1)
      .populate<{ action_template_id: ActionTemplateDocument }>(
        'action_template_id',
      )
      .lean();
  }

  async getUserActions(userId: string) {
    return this.userActionModel
      .find({ user_id: new Types.ObjectId(userId) })
      .populate<{ action_template_id: ActionTemplateDocument }>(
        'action_template_id',
      )
      .lean();
  }

  async updateUserAction(
    userId: string,
    actionTemplateId: string,
    updateData: Partial<
      ActionTemplateDocument & { next_due_date?: Date; total: number }
    >,
  ) {
    return this.userActionModel.updateOne(
      { user_id: userId, action_template_id: actionTemplateId },
      {
        $set: {
          frequency: updateData.frequency,
          next_due_date: updateData.next_due_date,
          total: updateData.total,
        },
      },
    );
  }

  async getPendingActionsNotInIds(ids: string[]) {
    return this.userActionModel
      .find({
        next_due_date: { $lte: new Date() },
        _id: { $nin: ids },
      })
      .populate('user_id')
      .exec();
  }
}
