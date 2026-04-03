import { Model, Types } from 'mongoose';
import { Queue } from 'bull';
import { Payroll, PayrollDocument, PayrollStatus } from './schemas/payroll.schema';
import { EmployeeDocument } from '../employees/schemas/employee.schema';
import { AttendanceDocument } from '../attendance/schemas/attendance.schema';
export declare class PayrollService {
    private payrollModel;
    private employeeModel;
    private attendanceModel;
    private payrollQueue;
    constructor(payrollModel: Model<PayrollDocument>, employeeModel: Model<EmployeeDocument>, attendanceModel: Model<AttendanceDocument>, payrollQueue: Queue);
    generateMonthlyPayroll(month: number, year: number, processedBy: string): Promise<{
        message: string;
        data: {
            jobId: import("bull").JobId;
        };
    }>;
    processPayrollForEmployee(employeeId: string, month: number, year: number, processedBy: string): Promise<import("mongoose").Document<unknown, {}, PayrollDocument> & Payroll & import("mongoose").Document<any, any, any> & {
        _id: Types.ObjectId;
    }>;
    getPayrollList(filters: {
        month?: number;
        year?: number;
        status?: PayrollStatus;
        page?: number;
        limit?: number;
    }): Promise<{
        message: string;
        data: {
            payrolls: Omit<import("mongoose").Document<unknown, {}, PayrollDocument> & Payroll & import("mongoose").Document<any, any, any> & {
                _id: Types.ObjectId;
            }, never>[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
    }>;
    getMyPayslips(employeeId: string, year?: number): Promise<{
        message: string;
        data: (import("mongoose").Document<unknown, {}, PayrollDocument> & Payroll & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        })[];
    }>;
    generateSalarySlipPDF(payrollId: string): Promise<Buffer>;
    markAsPaid(payrollId: string, paymentDetails: {
        paymentMethod: string;
        transactionId?: string;
        paymentDate?: string;
    }): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, PayrollDocument> & Payroll & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    getPayrollSummary(month: number, year: number): Promise<{
        message: string;
        data: any[];
    }>;
    private getWorkingDays;
}
