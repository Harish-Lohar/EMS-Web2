import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LeaveController } from './leave.controller';
import { LeaveService } from './leave.service';
import { LeaveRequest, LeaveRequestSchema } from './schemas/leave-request.schema';
import { LeaveType, LeaveTypeSchema } from '../leave-types/schemas/leave-type.schema';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { Holiday, HolidaySchema } from '../holidays/schemas/holiday.schema';
import { LeaveBalanceModule } from '../leave-balance/leave-balance.module';
import { HolidaysModule } from '../holidays/holidays.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LeaveRequest.name, schema: LeaveRequestSchema },
      { name: LeaveType.name, schema: LeaveTypeSchema },
      { name: User.name, schema: UserSchema },
      { name: Holiday.name, schema: HolidaySchema },
    ]),
    LeaveBalanceModule,
    HolidaysModule,
  ],
  controllers: [LeaveController],
  providers: [LeaveService],
  exports: [LeaveService],
})
export class LeaveModule {}
