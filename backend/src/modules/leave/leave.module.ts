import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LeaveController } from './leave.controller';
import { LeaveService } from './leave.service';
import { LeaveRequest, LeaveRequestSchema } from './schemas/leave-request.schema';
import { LeaveType, LeaveTypeSchema } from '../leave-types/schemas/leave-type.schema';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { Holiday, HolidaySchema } from '../holidays/schemas/holiday.schema';
import { Employee, EmployeeSchema } from '../employees/schemas/employee.schema';
import { Attendance, AttendanceSchema } from '../attendance/schemas/attendance.schema';
import { LeaveBalanceModule } from '../leave-balance/leave-balance.module';
import { HolidaysModule } from '../holidays/holidays.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LeaveRequest.name, schema: LeaveRequestSchema },
      { name: LeaveType.name, schema: LeaveTypeSchema },
      { name: User.name, schema: UserSchema },
      { name: Holiday.name, schema: HolidaySchema },
      { name: Employee.name, schema: EmployeeSchema },
      { name: Attendance.name, schema: AttendanceSchema },
    ]),
    LeaveBalanceModule,
    HolidaysModule,
    NotificationsModule,
  ],
  controllers: [LeaveController],
  providers: [LeaveService],
  exports: [LeaveService],
})
export class LeaveModule {}
