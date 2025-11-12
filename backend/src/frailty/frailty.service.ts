// backend/src/frailty/frailty.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UsersService } from 'src/users/users.service';
import { FieldResponseDto, SubmitFrailtyDto } from './dto/submit-frailty.dto';
import { FrailtyAssessmentField } from './schemas/frailty-assessment-field.schema';
import {
  FrailtyAssessmentForm,
  FrailtyAssessmentFormDocument,
} from './schemas/frailty-assessment-form.schema';
import {
  FrailtyAssessmentResponse,
  FrailtyAssessmentResponseDocument,
} from './schemas/frailty-assessment-response.schema';

@Injectable()
export class FrailtyService {
  constructor(
    @InjectModel(FrailtyAssessmentResponse.name)
    private responseModel: Model<FrailtyAssessmentResponseDocument>,
    @InjectModel(FrailtyAssessmentForm.name)
    private formModel: Model<FrailtyAssessmentFormDocument>,
    private userService: UsersService,
  ) { }

  // Get the active form
  async getActiveForm(): Promise<FrailtyAssessmentForm> {
    const formModel = await this.formModel.findOne({ isActive: true }).lean();
    if (!formModel)
      throw new NotFoundException(
        'Frailty Assessment is not available right now',
      );
    return formModel;
  }

  // Submit user responses
  async submitResponse(user: any, formId: string, body: SubmitFrailtyDto) {
    // Fetch form with fields for scoring
    const form = await this.formModel.findById(formId).lean();
    if (!form) throw new NotFoundException('Form not found');

    // Convert responses array to map for storing
    const responsesMap: Record<string, { label: string; value: any }> = {};
    body.responses.forEach((r: FieldResponseDto) => {
      responsesMap[r.fieldId] = { label: r.label, value: r.value };
    });

    const score = this.calculateScore(body.responses, form.fields);

    const category = this.getCategory(score);

    const responseDoc = new this.responseModel({
      user: user._id || user.uid,
      form: formId,
      responses: responsesMap,
      score,
      category,
    });

    await responseDoc.save();

    this.userService.updateUser(user.uid, { frailtyScore: score });

    // Progress onboarding stage
    const userDoc = await this.userService.getUserByUid(user.uid);
    if (userDoc && userDoc.onboarding_stage === 'frailty_assessment') {
      await this.userService.completeFrailtyStage(userDoc.id.toString());
    }
    if (userDoc?.onboarding_completed) {
      return { success: true, score, category, responseId: responseDoc._id, };
    }
    return { success: true, score, category, responseId: responseDoc._id, next_stage: "goal_selection" };
  }

  // Dynamic scoring based on field metadata
  private calculateScore(
    responses: FieldResponseDto[],
    formFields: FrailtyAssessmentField[],
  ): number {
    let score = 0;

    for (const r of responses) {
      const field = formFields.find((f) => f._id.toString() === r.fieldId);
      if (!field || !field.scoreMapping) continue;

      if (field.type === 'multi-select') {
        const values = Array.isArray(r.value) ? r.value : r.value.split(',');
        const minSelected = field.scoreMapping.minSelected || 1;
        if (values.length >= minSelected)
          score += field.scoreMapping.default || 1;
      } else {
        const points = field.scoreMapping[r.value];
        if (points) score += points;
      }
    }

    return score;
  }

  // Assign category based on total score
  private getCategory(score: number): string {
    if (score >= 3) return 'Frail';
    if (score >= 1) return 'Pre-Frail';
    return 'Non-Frail';
  }

  async getUserResponses(userId: string) {
    return this.responseModel
      .findOne({ user: new Types.ObjectId(userId) }) // filter by user
      .sort({ createdAt: -1 }) // sort descending by creation time
      .lean();
  }
}
