import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { LeaveTypesService } from './leave-types.service';
import { CreateLeaveTypeDto } from './dto/create-leave-type.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Leave Types')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leave-types')
export class LeaveTypesController {
  constructor(private readonly leaveTypesService: LeaveTypesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all leave types' })
  async getAll() {
    return this.leaveTypesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get leave type by ID' })
  async getOne(@Param('id') id: string) {
    return this.leaveTypesService.findById(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create leave type' })
  async create(@Body() dto: CreateLeaveTypeDto, @CurrentUser() user: any) {
    return this.leaveTypesService.create(dto, user._id);
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update leave type' })
  async update(@Param('id') id: string, @Body() dto: CreateLeaveTypeDto, @CurrentUser() user: any) {
    return this.leaveTypesService.update(id, dto, user._id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete leave type' })
  async delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.leaveTypesService.remove(id, user._id);
  }
}
