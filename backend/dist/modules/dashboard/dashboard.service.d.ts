import { Model } from 'mongoose';
import { Employee, EmployeeDocument } from '../employees/schemas/employee.schema';
import { AttendanceDocument } from '../attendance/schemas/attendance.schema';
import { LeaveDocument } from '../leave/schemas/leave.schema';
import { PayrollDocument } from '../payroll/schemas/payroll.schema';
export declare class DashboardService {
    private employeeModel;
    private attendanceModel;
    private leaveModel;
    private payrollModel;
    constructor(employeeModel: Model<EmployeeDocument>, attendanceModel: Model<AttendanceDocument>, leaveModel: Model<LeaveDocument>, payrollModel: Model<PayrollDocument>);
    getAdminDashboard(): Promise<{
        message: string;
        data: {
            kpis: {
                totalEmployees: number;
                activeEmployees: number;
                todayPresent: number;
                todayAbsent: number;
                attendanceRate: string;
                pendingLeaves: number;
                monthlyPayroll: any;
                processedPayrolls: any;
            };
            recentJoinees: (import("mongoose").Document<unknown, {}, EmployeeDocument> & Employee & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            })[];
            departmentStats: any[];
            monthlyHeadcount: any[];
        };
    }>;
    getAttendanceReport(month: number, year: number): Promise<any[]>;
    getLeaveReport(year: number): Promise<any[]>;
    getHeadcountTrend(): Promise<any[]>;
}
