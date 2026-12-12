import {
  Controller, Get, Post, Patch, Body, Query, Param, Res, UseGuards, StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { PayrollService } from './payroll.service';
import { PayrollStatus } from './schemas/payroll.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Payroll')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payroll')
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @Post('generate')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Generate monthly payroll for all employees' })
  generate(
    @Body() body: { month: number; year: number },
    @CurrentUser('_id') userId: string,
  ) {
    return this.payrollService.generateMonthlyPayroll(body.month, body.year, userId);
  }

  @Get()
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get payroll list with filters' })
  findAll(
    @Query('month') month: number,
    @Query('year') year: number,
    @Query('status') status: PayrollStatus,
    @Query('page') page: number,
    @Query('limit') limit: number,
  ) {
    return this.payrollService.getPayrollList({ month, year, status, page, limit });
  }

  @Get('summary')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get payroll summary for a month' })
  summary(@Query('month') month: number, @Query('year') year: number) {
    return this.payrollService.getPayrollSummary(
      month || new Date().getMonth() + 1,
      year || new Date().getFullYear(),
    );
  }

  @Get('my-payslips')
  @ApiOperation({ summary: 'Get my salary slips' })
  myPayslips(@CurrentUser() user: any, @Query('year') year: number) {
    return this.payrollService.getMyPayslips(user.employeeId?.toString() || user._id, year);
  }

  @Get(':id/slip')
  @ApiOperation({ summary: 'Download salary slip PDF' })
  async downloadSlip(@Param('id') id: string, @CurrentUser() user: any, @Res({ passthrough: true }) res: Response) {
    const pdfBuffer = await this.payrollService.generateSalarySlipPDF(id, user.employeeId?.toString() || user._id, user.role);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="salary-slip-${id}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    return new StreamableFile(pdfBuffer);
  }

  @Patch(':id/mark-paid')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Mark payroll as paid' })
  markPaid(
    @Param('id') id: string,
    @Body() body: { paymentMethod: string; transactionId?: string; paymentDate?: string },
  ) {
    return this.payrollService.markAsPaid(id, body);
  }
}
