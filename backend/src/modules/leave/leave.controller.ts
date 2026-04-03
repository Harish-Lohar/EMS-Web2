import { Controller, Get, Post, Patch, Body, Query, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  IsString, IsEnum, IsDateString, IsOptional, IsBoolean, IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeaveService } from './leave.service';
import { LeaveType, LeaveStatus } from './schemas/leave.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class ApplyLeaveDto {
  @ApiProperty({ enum: LeaveType }) @IsEnum(LeaveType) leaveType: LeaveType;
  @ApiProperty() @IsDateString() startDate: string;
  @ApiProperty() @IsDateString() endDate: string;
  @ApiProperty() @IsString() reason: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isHalfDay?: boolean;
  @ApiPropertyOptional({ enum: ['first_half', 'second_half'] }) @IsOptional() halfDayType?: string;
}

class ApproveLeaveDto {
  @ApiProperty({ enum: ['approve', 'reject'] }) @IsEnum(['approve', 'reject']) action: 'approve' | 'reject';
  @ApiPropertyOptional() @IsOptional() @IsString() rejectionReason?: string;
}

@ApiTags('Leave')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leave')
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Post('apply')
  @ApiOperation({ summary: 'Apply for leave' })
  apply(@CurrentUser() user: any, @Body() dto: ApplyLeaveDto) {
    return this.leaveService.applyLeave({ ...dto, employeeId: user.employeeId?.toString() || user._id });
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my leave requests' })
  myLeaves(@CurrentUser() user: any, @Query('page') page: number, @Query('limit') limit: number) {
    return this.leaveService.getMyLeaves(user.employeeId?.toString() || user._id, page, limit);
  }

  @Get('balance')
  @ApiOperation({ summary: 'Get my leave balance' })
  balance(@CurrentUser() user: any, @Query('year') year: number) {
    return this.leaveService.getLeaveBalance(user.employeeId?.toString() || user._id, year);
  }

  @Get('pending')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get all pending leave requests' })
  pending() {
    return this.leaveService.getPendingLeaves();
  }

  @Get('all')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get all leaves with filters' })
  all(
    @Query('status') status: LeaveStatus,
    @Query('month') month: number,
    @Query('year') year: number,
    @Query('page') page: number,
    @Query('limit') limit: number,
    @Query('employeeId') employeeId: string,
  ) {
    return this.leaveService.getAllLeaves({ status, month, year, page, limit, employeeId });
  }

  @Patch(':id/action')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Approve or reject leave (Admin, HR, Manager)' })
  approveLeave(
    @Param('id') id: string,
    @CurrentUser('_id') approvedBy: string,
    @Body() dto: ApproveLeaveDto,
  ) {
    return this.leaveService.approveLeave(id, approvedBy, dto.action, dto.rejectionReason);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a leave request' })
  cancel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.leaveService.cancelLeave(id, user.employeeId?.toString() || user._id);
  }
}
