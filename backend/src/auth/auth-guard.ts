// backend/src/auth/firebase-user.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import admin from '../firebase/firebase-admin';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader) throw new UnauthorizedException('No token provided');

    const token = authHeader.split(' ')[1];
    if (!token) throw new UnauthorizedException('Invalid token');

    try {
      const decoded = await admin.auth().verifyIdToken(token);
      const user = await this.usersService.getUserByUid(decoded.uid);

      if (!user) throw new UnauthorizedException('User not registered in DB');

      request.user = user; // attach full DB user
      return true;
    } catch (err) {
      throw new UnauthorizedException('Invalid token or user not found');
    }
  }
}
