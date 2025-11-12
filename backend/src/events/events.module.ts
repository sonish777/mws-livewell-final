import { Module } from '@nestjs/common';
import { EventController } from './events.controller';
import { EventService } from './events.service';
import { MongooseModule } from '@nestjs/mongoose';
import { EventSchema } from './schemas/event.schema';
import { UserEventsModule } from 'src/user-events/user-events.module';
import { UsersModule } from 'src/users/users.module';

/**
 * Description placeholder
 *
 * @export
 * @class EventsModule
 * @typedef {EventsModule}
 */
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Event.name, schema: EventSchema }]),
    UserEventsModule,
    UsersModule,
  ],
  controllers: [EventController],
  providers: [EventService],
  exports: [EventService],
})
export class EventsModule {}
