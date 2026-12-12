import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';
import { LeaveService } from './leave.service';
import { ApplyLeaveDto } from './dto/apply-leave.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { LeaveStatus } from '../../common/enums/leave-status.enum';

@ApiTags('Leave Management')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leave')
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Post('apply')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Apply for leave' })
  async applyLeave(@CurrentUser() user: any, @Body() dto: ApplyLeaveDto, @Req() req: any) {
    return this.leaveService.applyLeave(user._id, dto, req.ip);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my leave requests' })
  async myLeaves(
    @CurrentUser() user: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.leaveService.getMyLeaves(user._id, page, limit);
  }

  @Get('balance')
  @ApiOperation({ summary: 'Get my leave balance' })
  async balance(@CurrentUser() user: any, @Query('year') year?: string) {
    const parsedYear = year ? parseInt(year, 10) : undefined;
    return this.leaveService.getLeaveBalance(user._id, isNaN(parsedYear!) ? new Date().getFullYear() : parsedYear);
  }

  @Get('pending')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get pending leave requests' })
  async pending(@CurrentUser() user: any) {
    return this.leaveService.getPendingLeaves(user._id, user.role);
  }

  @Get('all')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get all leave requests with filters' })
  async all(
    @Query('status') status?: LeaveStatus,
    @Query('month') month?: number,
    @Query('year') year?: number,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('employeeId') employeeId?: string,
  ) {
    return this.leaveService.getAllLeaves({ status, month, year, page, limit, employeeId });
  }

  @Patch(':id/action')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve or reject leave' })
  async approveLeave(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: { action: 'approve' | 'reject'; rejectionReason?: string },
  ) {
    return this.leaveService.approveLeave(id, user._id, dto.action, dto.rejectionReason);
  }

  @Patch(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel leave request' })
  async cancel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.leaveService.cancelLeave(id, user._id);
  }
}
