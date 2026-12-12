import {
  Controller, Get, Post, Patch, Body, Query, Param, UseGuards, Res, StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { ExitService } from './exit.service';
import { ExitStatus, ExitType } from './schemas/exit.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Exit')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('exit')
export class ExitController {
  constructor(private readonly exitService: ExitService) {}

  @Post('initiate')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Initiate exit/resignation' })
  initiate(@Body() body: { employeeId: string; exitType: ExitType; resignationDate: string; reason: string; noticePeriodDays?: number }) {
    return this.exitService.initiateExit(body);
  }

  @Patch(':id/approve')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Approve exit request' })
  approve(@Param('id') id: string, @CurrentUser('_id') userId: string) {
    return this.exitService.approveExit(id, userId);
  }

  @Patch(':id/clearance')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Update clearance checklist' })
  updateClearance(
    @Param('id') id: string,
    @Body() body: { field: string; value: boolean },
  ) {
    return this.exitService.updateClearance(id, body.field, body.value);
  }

  @Patch(':id/settlement')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Process final settlement' })
  settlement(
    @Param('id') id: string,
    @Body() body: { pendingSalary?: number; leaveEncashment?: number; gratuity?: number; deductions?: number },
  ) {
    return this.exitService.processFinalSettlement(id, body);
  }

  @Patch(':id/complete')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Mark exit as complete' })
  complete(@Param('id') id: string) {
    return this.exitService.completeExit(id);
  }

  @Patch(':id/withdraw')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Withdraw exit and restore employee to active' })
  withdraw(@Param('id') id: string) {
    return this.exitService.withdrawExit(id);
  }

  @Get(':id/experience-letter')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Generate experience letter PDF' })
  async experienceLetter(@Param('id') id: string, @Res({ passthrough: true }) res: Response) {
    const pdf = await this.exitService.generateExperienceLetter(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="experience-letter-${id}.pdf"`,
    });
    return new StreamableFile(pdf);
  }

  @Get()
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get exit requests list' })
  findAll(@Query('status') status: ExitStatus, @Query('page') page: number, @Query('limit') limit: number) {
    return this.exitService.getExitList({ status, page, limit });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get exit request by ID' })
  findOne(@Param('id') id: string) {
    return this.exitService.getExitById(id);
  }
}
