// src/actions/actions.service.ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import { Model, Types } from 'mongoose';
import { FrailtyService } from 'src/frailty/frailty.service';
import { UserActionsService } from 'src/user-actions/user-actions.service';
import { UserDocument } from 'src/users/user.schema';
import { AI_SUGGESTED_TEMPLATES } from './constants/ai-suggested-actions.template';
import {
  ActionTemplate,
  ActionTemplateDocument,
} from './schemas/action-template.schema';
import {
  UserSuggestedAction,
  UserSuggestedActionDocument,
} from './schemas/user-suggested-action.schema';

@Injectable()
export class ActionsService {
  constructor(
    @InjectModel(ActionTemplate.name)
    private actionTemplateModel: Model<ActionTemplateDocument>,
    @InjectModel(UserSuggestedAction.name)
    private userSuggestedActionModel: Model<UserSuggestedActionDocument>,

    private readonly userActionsService: UserActionsService,
    private readonly frailtyService: FrailtyService,
  ) { }

  // 1️⃣ Create global templates
  async createTemplates(templates: Partial<ActionTemplate>[]) {
    return this.actionTemplateModel.insertMany(templates);
  }

  // 2️⃣ Get all templates
  async getAllTemplates() {
    return this.actionTemplateModel.find().exec();
  }

  // 3️⃣ Store personalized suggestions for user
  async storeUserSuggestions(
    userId: string,
    templates: ActionTemplateDocument[],
    frailty_score: number,
  ) {
    const docs = templates.map((t) => ({
      user_id: userId,
      action_template_id: t._id,
      frailty_score,
      selected: false,
    }));
    return this.userSuggestedActionModel.insertMany(docs);
  }

  // 4️⃣ Get pending suggestions for a user
  async getPendingSuggestions(userId: string) {
    return this.userSuggestedActionModel
      .find({ user_id: userId, selected: false })
      .populate(
        'action_template_id',
        'title description category target_value target_unit frequency difficulty_level',
      )
      .exec();
  }

  // 5️⃣ Mark suggestions as selected
  async selectSuggestions(userId: string, suggestedActionIds: string[]) {
    // Enforce minimum 2 goals
    if (suggestedActionIds.length < 2) {
      throw new BadRequestException('You must select at least 2 goals');
    }
    const userObjectId = new Types.ObjectId(userId);
    const suggestedObjectIds = suggestedActionIds.map(
      (id) => new Types.ObjectId(id),
    );
    const data = await this.userSuggestedActionModel.find({
      user_id: userObjectId,
      action_template_id: { $in: suggestedObjectIds },
    });
    await this.userSuggestedActionModel.updateMany(
      {
        user_id: userObjectId,
        action_template_id: { $in: suggestedObjectIds },
      },
      { $set: { selected: true } },
    );

    const updated = await this.userSuggestedActionModel
      .find({
        user_id: userObjectId,
        action_template_id: { $in: suggestedObjectIds },
      })
      .populate('action_template_id')
      .lean();

    if (!updated.length) return [];

    await this.userActionsService.createFromSelectedSuggestions(userId);

    return updated.map((s) => ({
      ...s.action_template_id,
      selected: s.selected,
    }));
  }

  async getOrCreateSuggestions(user: UserDocument) {
    const existing = await this.userSuggestedActionModel
      .find({ user_id: user._id })
      .populate('action_template_id')
      .exec();

    if (existing.length > 0) {
      // Return only the populated action_template objects
      if (existing.length > 0) {
        return existing.map((s) => ({
          ...(s.action_template_id as any).toObject(), // action details
          selected: s.selected, // whether user has selected it
        }));
      }
    }

    const userResponses = await this.frailtyService.getUserResponses(user?._id?.toString()!);
    if (!userResponses)
      throw new NotFoundException(
        "User hasn't submitted the initial frailty assessment",
      );
    const normalizedResponses = Object.values(userResponses.responses).map(
      (r) => ({
        label: r.label,
        value: r.value,
      }),
    );
    const payload = {
      uid: user.uid,
      frailtyScore: user.frailtyScore,
      responses: normalizedResponses,
    };
    let aiSuggestedActions = AI_SUGGESTED_TEMPLATES;
    try {
      const response = await axios.post(
        `${process.env.AI_SERVER_BASE_URL}/frailty_routine`,
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
      if (response.data?.actions?.length) {
        console.log(
          '🚀 ~ ActionsService ~ getOrCreateSuggestions ~ response.data?.actions:',
          response.data?.actions,
        );
        aiSuggestedActions = response.data.actions;
      }
    } catch (error) {
      console.log(
        '🚀 ~ ActionsService ~ getOrCreateSuggestions ~ error:',
        error,
      );
    }
    const savedTemplates =
      await this.actionTemplateModel.insertMany(aiSuggestedActions);

    const frailtyScore = user.frailtyScore ?? 0;
    const createdSuggestions = await Promise.all(
      savedTemplates.map((template) =>
        this.userSuggestedActionModel.create({
          user_id: user._id,
          action_template_id: template._id,
          frailty_score: frailtyScore,
        }),
      ),
    );

    const created = await this.userSuggestedActionModel
      .find({ user_id: user._id })
      .populate('action_template_id')
      .exec();

    return created.map((s) => s.action_template_id);
  }

  async updateTemplate(
    templateId: string,
    updateData: Partial<ActionTemplate>,
  ) {
    return this.actionTemplateModel.updateOne(
      { _id: templateId },
      {
        $set: {
          name: updateData.title,
          description: updateData.description,
          category: updateData.category,
          target_value: updateData.target_value,
          unit: updateData.target_unit,
        },
      },
    );
  }
}