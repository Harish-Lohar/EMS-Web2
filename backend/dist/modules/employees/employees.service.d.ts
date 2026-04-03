import { Model, Types } from 'mongoose';
import { Employee, EmployeeDocument } from './schemas/employee.schema';
import { UserDocument } from '../auth/schemas/user.schema';
import { CreateEmployeeDto, UpdateEmployeeDto, UpdateSalaryDto, EmployeeFilterDto } from './dto/employee.dto';
import { Role } from '../../common/decorators/roles.decorator';
export declare class EmployeesService {
    private employeeModel;
    private userModel;
    constructor(employeeModel: Model<EmployeeDocument>, userModel: Model<UserDocument>);
    create(dto: CreateEmployeeDto, creatorRole: Role, requesterId?: string): Promise<{
        tempPassword?: string;
        message: string;
        data: import("mongoose").Document<unknown, {}, EmployeeDocument> & Employee & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    findAll(filter: EmployeeFilterDto, requesterRole?: Role): Promise<{
        message: string;
        data: {
            employees: (import("mongoose").FlattenMaps<EmployeeDocument> & {
                _id: Types.ObjectId;
            })[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
    }>;
    findOne(id: string, requesterRole?: Role): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, EmployeeDocument> & Employee & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    findByUserId(userId: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, EmployeeDocument> & Employee & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    update(id: string, dto: UpdateEmployeeDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, EmployeeDocument> & Employee & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    updateSalary(id: string, dto: UpdateSalaryDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, EmployeeDocument> & Employee & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    remove(id: string): Promise<{
        message: string;
    }>;
    getDepartments(): Promise<{
        message: string;
        data: any[];
    }>;
    getStats(): Promise<{
        message: string;
        data: {
            total: number;
            active: number;
            onLeave: number;
            resigned: number;
            byDepartment: any[];
        };
    }>;
    private generateTempPassword;
    private calculateSalary;
    private generateEmployeeId;
}
