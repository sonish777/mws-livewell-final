import { Injectable, Logger } from '@nestjs/common';
import admin from '../firebase/firebase-admin';
import { UsersService } from 'src/users/users.service';
import { Expo } from 'expo-server-sdk';

@Injectable()
export class NotificationsService {
  constructor(private readonly usersService: UsersService) { }

  private readonly logger = new Logger(NotificationsService.name);
  private readonly expo = new Expo();

  /**
   * Send a notification to either Expo push token or FCM token
   */
  async sendNotificationToToken(token: string, title: string, body: string) {
    try {
      if (Expo.isExpoPushToken(token)) {
        // Handle Expo push token
        const messages = [{ to: token, title, body, sound: 'default' }];
        const chunks = this.expo.chunkPushNotifications(messages);

        for (const chunk of chunks) {
          const receipts = await this.expo.sendPushNotificationsAsync(chunk);
          this.logger.log(`✅ Expo notification sent: ${JSON.stringify(receipts)}`);
        }
        return { success: true, type: 'expo' };
      } else {
        // Handle FCM token (web or custom dev client)
        const message = {
          notification: { title, body },
          token,
        };
        const response = await admin.messaging().send(message);
        this.logger.log(`✅ FCM notification sent: ${response}`);
        return { success: true, type: 'fcm', response };
      }
    } catch (error) {
      this.logger.error('Error sending notification', error);
      throw error;
    }
  }

  /**
   * Register a token (Expo or FCM) for a user
   */
  async registerToken(userId: string, token: string) {
    await this.usersService.updateUser(userId, {
      fcmToken: token, // you could rename to 'pushToken' if you want
    });
    return { message: 'Token updated successfully' };
  }
}
