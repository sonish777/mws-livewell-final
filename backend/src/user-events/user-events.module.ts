import { Module } from '@nestjs/common';
import { UserEventsController } from './user-events.controller';
import { UserEventsService } from './user-events.service';
import { MongooseModule } from '@nestjs/mongoose';
import { UserEvent, UserEventSchema } from './schemas/user-event.schema';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: UserEvent.name,
        schema: UserEventSchema,
      },
    ]),
    UsersModule,
  ],
  controllers: [UserEventsController],
  providers: [UserEventsService],
  exports: [UserEventsService],
})
export class UserEventsModule {}
