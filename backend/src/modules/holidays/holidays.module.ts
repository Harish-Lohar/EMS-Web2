import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HolidaysController } from './holidays.controller';
import { HolidaysService } from './holidays.service';
import { Holiday, HolidaySchema } from './schemas/holiday.schema';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Holiday.name, schema: HolidaySchema }]),
    NotificationsModule,
    AuthModule,
  ],
  controllers: [HolidaysController],
  providers: [HolidaysService],
  exports: [MongooseModule],
})
export class HolidaysModule {}
