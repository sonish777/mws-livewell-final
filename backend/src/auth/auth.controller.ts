import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard } from './firebase-auth.guard';
import { UsersService } from 'src/users/users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { ApiBearerAuth, ApiTags, ApiBody } from '@nestjs/swagger';

@ApiTags('auth')
@ApiBearerAuth() // enables Authorization header input in Swagger
@Controller('auth')
export class AuthController {
  constructor(private usersService: UsersService) {}

  @UseGuards(FirebaseAuthGuard)
  @Post('signup')
  @ApiBody({ type: CreateUserDto })
  async signup(@Req() req, @Body() body: CreateUserDto) {
    const { uid, email } = req.user; // from Firebase token after verification
    return this.usersService.createUser({
      uid,
      email,
      name: body.displayName || '',
    });
  }
}
