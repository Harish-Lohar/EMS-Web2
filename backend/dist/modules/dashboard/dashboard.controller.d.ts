import { DashboardService } from './dashboard.service';
export declare class DashboardController {
    private readonly dashboardService;
    constructor(dashboardService: DashboardService);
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
            recentJoinees: (import("mongoose").Document<unknown, {}, import("../employees/schemas/employee.schema").EmployeeDocument> & import("../employees/schemas/employee.schema").Employee & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            })[];
            departmentStats: any[];
            monthlyHeadcount: any[];
        };
    }>;
    attendanceReport(month: number, year: number): Promise<any[]>;
    leaveReport(year: number): Promise<any[]>;
    headcount(): Promise<any[]>;
}
