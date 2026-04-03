import { Job } from 'bull';
import { Model } from 'mongoose';
import { PayrollService } from './payroll.service';
import { EmployeeDocument } from '../employees/schemas/employee.schema';
export declare class PayrollProcessor {
    private payrollService;
    private employeeModel;
    private readonly logger;
    constructor(payrollService: PayrollService, employeeModel: Model<EmployeeDocument>);
    handleGeneratePayroll(job: Job<{
        month: number;
        year: number;
        processedBy: string;
    }>): Promise<{
        processed: number;
        total: number;
        errors: string[];
    }>;
}
