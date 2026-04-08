import {
  Controller,
  Get,
  Query,
  UseGuards,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { LeaveBalanceService } from './leave-balance.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Leave Balance')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leave-balance')
export class LeaveBalanceController {
  constructor(private readonly leaveBalanceService: LeaveBalanceService) {}

  @Get('my')
  @ApiOperation({ summary: 'Get my leave balances' })
  async getMyBalances(@CurrentUser() user: any, @Query('year') year?: number) {
    return this.leaveBalanceService.getAllBalances(user._id, year || new Date().getFullYear());
  }

  @Get('employee/:employeeId')
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get employee leave balances' })
  async getEmployeeBalances(@Param('employeeId') employeeId: string, @Query('year') year?: number) {
    return this.leaveBalanceService.getAllBalances(employeeId, year || new Date().getFullYear());
  }

  @Get('all')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get all employee balances' })
  async getAllBalances(@Query('year') year?: number) {
    return this.leaveBalanceService.getAllEmployeeBalances(year || new Date().getFullYear());
  }

  @Get('team')
  @Roles(Role.MANAGER)
  @ApiOperation({ summary: 'Get team leave balances' })
  async getTeamBalances(@CurrentUser() user: any, @Query('year') year?: number) {
    return this.leaveBalanceService.getTeamBalances(user._id, year || new Date().getFullYear());
  }
}
