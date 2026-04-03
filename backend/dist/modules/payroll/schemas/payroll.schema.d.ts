import { Document, Types } from 'mongoose';
export type PayrollDocument = Payroll & Document;
export declare enum PayrollStatus {
    DRAFT = "draft",
    PROCESSED = "processed",
    PAID = "paid",
    CANCELLED = "cancelled"
}
export declare class Payroll {
    employeeId: Types.ObjectId;
    month: number;
    year: number;
    payPeriodStart: Date;
    payPeriodEnd: Date;
    basic: number;
    hra: number;
    conveyanceAllowance: number;
    medicalAllowance: number;
    specialAllowance: number;
    overtimePay: number;
    bonus: number;
    grossEarnings: number;
    pf: number;
    esi: number;
    tds: number;
    loanDeduction: number;
    otherDeductions: number;
    totalDeductions: number;
    netSalary: number;
    workingDays: number;
    presentDays: number;
    absentDays: number;
    leaveDays: number;
    overtimeHours: number;
    status: PayrollStatus;
    paymentDate: Date;
    paymentMethod: string;
    transactionId: string;
    salarySlipUrl: string;
    processedBy: Types.ObjectId;
}
export declare const PayrollSchema: import("mongoose").Schema<Payroll, import("mongoose").Model<Payroll, any, any, any, Document<unknown, any, Payroll> & Payroll & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Payroll, Document<unknown, {}, import("mongoose").FlatRecord<Payroll>> & import("mongoose").FlatRecord<Payroll> & {
    _id: Types.ObjectId;
}>;
