import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get admin dashboard summary' })
  getAdminDashboard() {
    return this.dashboardService.getAdminDashboard();
  }

  @Get('attendance-report')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Monthly attendance report' })
  attendanceReport(@Query('month') month: number, @Query('year') year: number) {
    return this.dashboardService.getAttendanceReport(
      month || new Date().getMonth() + 1,
      year || new Date().getFullYear(),
    );
  }

  @Get('leave-report')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Annual leave report' })
  leaveReport(@Query('year') year: number) {
    return this.dashboardService.getLeaveReport(year || new Date().getFullYear());
  }

  @Get('headcount-trend')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Headcount trend over time' })
  headcount() {
    return this.dashboardService.getHeadcountTrend();
  }
}
