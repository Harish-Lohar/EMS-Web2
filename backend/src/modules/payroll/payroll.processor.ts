import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { PayrollService } from './payroll.service';

@Processor('payroll')
export class PayrollProcessor {
  private readonly logger = new Logger(PayrollProcessor.name);

  constructor(private payrollService: PayrollService) {}

  @Process('generate-payroll')
  async handleGeneratePayroll(job: Job<{ month: number; year: number; processedBy: string }>) {
    const { month, year, processedBy } = job.data;
    this.logger.log(`Processing payroll for ${month}/${year}`);

    const result = await this.payrollService.runPayrollGeneration(
      month,
      year,
      processedBy,
      (done, total) => job.progress(Math.round((done / total) * 100)),
    );

    return result;
  }
}
