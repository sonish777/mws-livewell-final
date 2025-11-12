import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import dayjs from 'dayjs';
import { InjectModel } from '@nestjs/mongoose';
import {
  InteractionLog,
  InteractionLogDocument,
} from './interaction-log.schema';
import { Model } from 'mongoose';
import { UsersService } from 'src/users/users.service';
import { UserActionsService } from 'src/user-actions/user-actions.service';
import {
  UserAction,
  UserActionDocument,
} from 'src/user-actions/schemas/user-action.schema';
import { Types } from 'mongoose';
import { User, UserDocument } from 'src/users/user.schema';

interface AddLogDto {
  user_id: string;
  type: string;
  ref_id?: string;
  ref_name?: string;
  metadata?: any;
}

@Injectable()
export class InteractionLogsService {
  private readonly logger = new Logger(InteractionLogsService.name);

  constructor(
    @InjectQueue('interaction-logs') private readonly logQueue: Queue,
    @InjectModel(InteractionLog.name)
    private readonly interactionLogModel: Model<InteractionLogDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly usersService: UsersService,
    // private readonly userActionService: UserActionsService,
    @InjectModel(UserAction.name)
    private readonly userActionModel: Model<UserActionDocument>,
  ) { }

  async addLog(dto: AddLogDto) {
    try {
      await this.logQueue.add('create-log', dto, {
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: false,
        removeOnFail: false,
      });
    } catch (error) {
      this.logger.error(
        'Failed to enqueue interaction log',
        error?.message || error,
      );
    }
  }

  async getInactiveUsers(days = 7) {
    const cutoff = dayjs().subtract(days, 'day').toDate();

    const recentActiveLogs = await this.interactionLogModel.aggregate([
      {
        $match: {
          type: { $in: ['action_completed', 'action_progress'] },
          createdAt: { $gte: cutoff },
        },
      },
      { $group: { _id: '$user_id' } },
    ]);

    const recentActiveUserIds = recentActiveLogs.map((l) => l._id);

    const allTimeActiveLogs = await this.interactionLogModel.aggregate([
      {
        $match: {
          type: { $in: ['action_completed', 'action_progress'] },
        },
      },
      { $group: { _id: '$user_id' } },
    ]);

    const allTimeActiveUserIds = allTimeActiveLogs.map((l) => l._id);

    const twoDaysAgo = dayjs().subtract(2, 'day').toDate();

    const inactiveUsers = await this.userModel
      .find({
        _id: {
          $in: allTimeActiveUserIds, // Had activity before
          $nin: recentActiveUserIds  // But not recently
        },
        onboarding_completed: true,
        createdAt: { $lte: twoDaysAgo }, // Registered at least 2 days ago
      })
      .lean();

    return inactiveUsers;
  }

  async getUsersWithPendingGoals() {
    // Find all action_completed logs for today or later
    const completedLogs = await this.interactionLogModel
      .find({
        type: 'action_completed',
        createdAt: { $gte: dayjs().startOf('day').toDate() },
      })
      .exec();

    const completedActionIds = completedLogs.map((log) =>
      log.metadata?._id.toString(),
    );

    // Find users with due UserActions that haven't been completed
    // Assume you have a UserAction model injected as `userActionModel`
    const pendingActions = await this.userActionModel
      .find({
        next_due_date: { $lte: new Date() },
        _id: { $nin: completedActionIds },
      })
      .populate('user_id')
      .exec();

    // Return unique users
    const users = Array.from(
      new Set(pendingActions.map((a) => a.user_id?._id?.toString())),
    );

    const twoHoursAgo = dayjs().subtract(5, 'hours').toDate();
    return this.usersService.findInGivenIds(users, {
      createdAt: { $lte: twoHoursAgo }
    });
  }

  async getLogsByDateRange(
    userId: string,
    startDate: Date,
    endDate: Date,
    types?: string[]
  ) {
    const query: any = {
      user_id: new Types.ObjectId(userId),
      createdAt: { $gte: startDate, $lte: endDate },
    };

    if (types && types.length > 0) {
      query.type = { $in: types };
    }

    return this.interactionLogModel.find(query).lean();
  }
}
