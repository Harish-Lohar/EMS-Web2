import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { Attendance, AttendanceSchema } from './schemas/attendance.schema';
import { Employee, EmployeeSchema } from '../employees/schemas/employee.schema';
import { Holiday, HolidaySchema } from '../holidays/schemas/holiday.schema';
import { LeaveType, LeaveTypeSchema } from '../leave-types/schemas/leave-type.schema';
import { LeaveBalance, LeaveBalanceSchema } from '../leave-balance/schemas/leave-balance.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Attendance.name, schema: AttendanceSchema },
      { name: Employee.name, schema: EmployeeSchema },
      { name: Holiday.name, schema: HolidaySchema },
      { name: LeaveType.name, schema: LeaveTypeSchema },
      { name: LeaveBalance.name, schema: LeaveBalanceSchema },
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
