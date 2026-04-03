import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PayrollService } from './payroll.service';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';

@Processor('payroll')
export class PayrollProcessor {
  private readonly logger = new Logger(PayrollProcessor.name);

  constructor(
    private payrollService: PayrollService,
    @InjectModel(Employee.name) private employeeModel: Model<EmployeeDocument>,
  ) {}

  @Process('generate-payroll')
  async handleGeneratePayroll(job: Job<{ month: number; year: number; processedBy: string }>) {
    const { month, year, processedBy } = job.data;
    this.logger.log(`Processing payroll for ${month}/${year}`);

    const employees = await this.employeeModel.find({ status: 'active' }).select('_id');
    let processed = 0;
    const errors: string[] = [];

    for (const employee of employees) {
      try {
        await this.payrollService.processPayrollForEmployee(
          employee._id.toString(), month, year, processedBy,
        );
        processed++;
        await job.progress(Math.round((processed / employees.length) * 100));
      } catch (err) {
        errors.push(`${employee._id}: ${err.message}`);
        this.logger.error(`Failed to process payroll for ${employee._id}: ${err.message}`);
      }
    }

    this.logger.log(`Payroll processed: ${processed}/${employees.length} employees`);
    return { processed, total: employees.length, errors };
  }
}
