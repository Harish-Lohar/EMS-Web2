import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import {
  CreateEmployeeDto, UpdateEmployeeDto, UpdateSalaryDto, EmployeeFilterDto,
} from './dto/employee.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Employees')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Create new employee (Admin, HR)' })
  create(@Body() dto: CreateEmployeeDto, @CurrentUser('role') userRole: Role, @CurrentUser('_id') requesterId: string) {
    return this.employeesService.create(dto, userRole, requesterId);
  }

  @Get()
  @Roles(Role.ADMIN, Role.HR, Role.MANAGER)
  @ApiOperation({ summary: 'Get all employees with filters' })
  findAll(@Query() filter: EmployeeFilterDto, @CurrentUser('role') requesterRole: Role) {
    return this.employeesService.findAll(filter, requesterRole);
  }

  @Get('departments')
  @ApiOperation({ summary: 'Get all departments' })
  getDepartments() {
    return this.employeesService.getDepartments();
  }

  @Get('stats')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get employee statistics' })
  getStats() {
    return this.employeesService.getStats();
  }

  @Get('me')
  @ApiOperation({ summary: 'Get own employee profile' })
  getMyProfile(@CurrentUser('_id') userId: string) {
    return this.employeesService.findByUserId(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get employee by ID' })
  findOne(@Param('id') id: string, @CurrentUser('role') requesterRole: Role) {
    return this.employeesService.findOne(id, requesterRole);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Update employee (Admin, HR)' })
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.employeesService.update(id, dto);
  }

  @Patch(':id/salary')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Update employee salary structure' })
  updateSalary(@Param('id') id: string, @Body() dto: UpdateSalaryDto) {
    return this.employeesService.updateSalary(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete employee (Admin only)' })
  remove(@Param('id') id: string) {
    return this.employeesService.remove(id);
  }
}
