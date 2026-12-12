import {
  Controller, Get, Post, Body, Query, UseGuards, Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { AttendanceStatus } from './schemas/attendance.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class CheckInDto {
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
}

class ManualEntryDto {
  @ApiPropertyOptional() @IsString() employeeId: string;
  @ApiPropertyOptional() @IsDateString() date: string;
  @ApiPropertyOptional({ enum: AttendanceStatus }) @IsEnum(AttendanceStatus) status: AttendanceStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() checkIn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() checkOut?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() remarks?: string;
}

@ApiTags('Attendance')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('check-in')
  @ApiOperation({ summary: 'Employee check-in' })
  checkIn(@CurrentUser() user: any, @Body() dto: CheckInDto) {
    return this.attendanceService.checkIn(user.employeeId?.toString() || user._id, dto.location);
  }

  @Post('check-out')
  @ApiOperation({ summary: 'Employee check-out' })
  checkOut(@CurrentUser() user: any, @Body() dto: CheckInDto) {
    return this.attendanceService.checkOut(user.employeeId?.toString() || user._id, dto.location);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my attendance for a month' })
  @ApiQuery({ name: 'month', type: Number })
  @ApiQuery({ name: 'year', type: Number })
  getMyAttendance(
    @CurrentUser() user: any,
    @Query('month') month: number,
    @Query('year') year: number,
  ) {
    return this.attendanceService.getMyAttendance(
      user.employeeId?.toString() || user._id,
      month || new Date().getMonth() + 1,
      year || new Date().getFullYear(),
    );
  }

  @Get('team')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get team attendance for a date' })
  getTeamAttendance(@Query('date') date: string, @Query('department') department?: string) {
    return this.attendanceService.getTeamAttendance(date || new Date().toISOString(), department);
  }

  @Post('manual')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Manual attendance entry (Admin, HR)' })
  manualEntry(@CurrentUser('_id') markedBy: string, @Body() dto: ManualEntryDto) {
    return this.attendanceService.manualEntry({ ...dto, markedBy });
  }

  @Get('report')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Monthly attendance report' })
  monthlyReport(@Query('month') month: number, @Query('year') year: number) {
    return this.attendanceService.getMonthlyReport(
      month || new Date().getMonth() + 1,
      year || new Date().getFullYear(),
    );
  }

  @Get('employee/:employeeId')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get attendance records for a specific employee (Admin, HR, Manager)' })
  getEmployeeAttendance(
    @Param('employeeId') employeeId: string,
    @Query('month') month: number,
    @Query('year') year: number,
  ) {
    return this.attendanceService.getAttendanceByEmployeeId(
      employeeId,
      month || new Date().getMonth() + 1,
      year || new Date().getFullYear(),
    );
  }
}
