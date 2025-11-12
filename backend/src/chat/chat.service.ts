import { Injectable, Req } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Chat, ChatDocument } from './schemas/chat.schema';
import axios from 'axios';
import { CreateChatDto } from './dtos/create-chat.dto';
import { UserDocument } from 'src/users/user.schema';
import { UserActionsService } from 'src/user-actions/user-actions.service';
import { ActionsService } from 'src/actions/actions.service';
import { ActionTemplateDocument } from 'src/actions/schemas/action-template.schema';
import { RemindersService } from 'src/reminders/reminders.service';

@Injectable()
export class ChatService {
  private aiBaseUrl = process.env.AI_SERVER_BASE_URL;

  constructor(
    @InjectModel(Chat.name) private chatModel: Model<ChatDocument>,
    private readonly actionsService: ActionsService, // inject ActionsService
    private readonly userActionsService: UserActionsService,
    private readonly remindersService: RemindersService,
  ) {}

  // Create a new chat
  async createChat(user: UserDocument, createChatDto: CreateChatDto) {
    // Call AI API
    const userId = user.id;
    const aiResponse = await this.sendToAI(user.uid, createChatDto.userMessage);
    console.log('🚀 ~ ChatService ~ createChat ~ aiResponse:', aiResponse);

    // If AI response is an action goal, create the goal
    if (aiResponse.type === 'action' && aiResponse.payload) {
      const customGoalCount =
        await this.userActionsService.countCustomGoals(userId);

      if (customGoalCount >= 3) {
        // Return a friendly message instead of creating the goal
        const chat = new this.chatModel({
          userId: userId,
          userMessage: createChatDto.userMessage,
          aiMessage:
            "You've reached the maximum of 3 custom goals for today.",
          aiPayload: {
            type: 'limit_reached',
            message: 'Maximum custom goals reached',
          },
        });

        await chat.save();

        return {
          aiMessage:
            "You've reached the maximum of 3 custom goals for today.",
        };
      }

      const payload = aiResponse.payload;

      // 1️⃣ Create a global action template
      const [template] = (await this.actionsService.createTemplates([
        {
          title: payload.title!,
          description: payload.description!,
          category: payload.category!,
          target_value: payload.target_value,
          target_unit: payload.target_unit,
          frequency: payload.frequency,
          difficulty_level: payload.difficulty_level,
          is_custom: true,
        },
      ])) as ActionTemplateDocument[];
      // 2️⃣ Create a UserAction linking this template to the user
      await this.userActionsService.createFromTemplate(userId, template);
    }

    if (aiResponse.type === 'reminder' && aiResponse.payload) {
      await this.remindersService.createReminder(userId, {
        title: aiResponse.payload.title,
        date_time: aiResponse.payload.date_time,
      });
    }

    const chat = new this.chatModel({
      userId: userId,
      userMessage: createChatDto.userMessage,
      aiMessage: aiResponse.message,
      aiPayload: aiResponse,
    });

    await chat.save();
    return {
      aiMessage: aiResponse.message,
    };
  }

  private async sendToAI(userId, userInput: string): Promise<any> {
    if (!this.aiBaseUrl) {
      throw new Error('AI_SERVER_BASE_URL not set in .env');
    }

    try {
      const response = await axios.post(
        `${this.aiBaseUrl}/chat`,
        { text: userInput, uid: userId },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
      console.log('🚀 ~ ChatService ~ sendToAI ~ response:', response.data);
      return response.data;
    } catch (err) {
      console.log(err.response.data);
      console.log('Error calling AI server:', err.message || err);
      // fallback simple response
      return {
        type: 'chat',
        message: 'Sorry, something went wrong.',
      };
    }
  }

  async getChatsPaginated(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;

    const chats = await this.chatModel
      .find({ userId })
      .sort({ createdAt: 1 })
      .select('userMessage aiMessage createdAt')
      .skip(skip)
      .limit(limit)
      .lean<Chat>() // <-- explicit type
      .exec();
    const total: number = await this.chatModel.countDocuments({ userId });

    return {
      data: chats,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
