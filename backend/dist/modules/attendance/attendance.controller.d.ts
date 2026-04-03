import { AttendanceService } from './attendance.service';
import { AttendanceStatus } from './schemas/attendance.schema';
declare class CheckInDto {
    location?: string;
}
declare class ManualEntryDto {
    employeeId: string;
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    remarks?: string;
}
export declare class AttendanceController {
    private readonly attendanceService;
    constructor(attendanceService: AttendanceService);
    checkIn(user: any, dto: CheckInDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/attendance.schema").AttendanceDocument> & import("./schemas/attendance.schema").Attendance & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    checkOut(user: any, dto: CheckInDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/attendance.schema").AttendanceDocument> & import("./schemas/attendance.schema").Attendance & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    getMyAttendance(user: any, month: number, year: number): Promise<{
        message: string;
        data: {
            records: (import("mongoose").Document<unknown, {}, import("./schemas/attendance.schema").AttendanceDocument> & import("./schemas/attendance.schema").Attendance & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            })[];
            summary: {
                present: number;
                absent: number;
                halfDay: number;
                onLeave: number;
                wfh: number;
                totalHours: string;
                overtimeHours: string;
            };
        };
    }>;
    getTeamAttendance(date: string, department?: string): Promise<{
        message: string;
        data: Omit<import("mongoose").Document<unknown, {}, import("./schemas/attendance.schema").AttendanceDocument> & import("./schemas/attendance.schema").Attendance & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        }, never>[];
    }>;
    manualEntry(markedBy: string, dto: ManualEntryDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/attendance.schema").AttendanceDocument> & import("./schemas/attendance.schema").Attendance & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    monthlyReport(month: number, year: number): Promise<any[]>;
    getEmployeeAttendance(employeeId: string, month: number, year: number): Promise<{
        message: string;
        data: {
            records: (import("mongoose").Document<unknown, {}, import("./schemas/attendance.schema").AttendanceDocument> & import("./schemas/attendance.schema").Attendance & import("mongoose").Document<any, any, any> & {
                _id: import("mongoose").Types.ObjectId;
            })[];
            summary: {
                present: number;
                absent: number;
                halfDay: number;
                onLeave: number;
                wfh: number;
                totalHours: string;
                overtimeHours: string;
            };
        };
    }>;
}
export {};
