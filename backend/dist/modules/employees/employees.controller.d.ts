import { EmployeesService } from './employees.service';
import { CreateEmployeeDto, UpdateEmployeeDto, UpdateSalaryDto, EmployeeFilterDto } from './dto/employee.dto';
import { Role } from '../../common/decorators/roles.decorator';
export declare class EmployeesController {
    private readonly employeesService;
    constructor(employeesService: EmployeesService);
    create(dto: CreateEmployeeDto, userRole: Role, requesterId: string): Promise<{
        tempPassword?: string;
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/employee.schema").EmployeeDocument> & import("./schemas/employee.schema").Employee & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    findAll(filter: EmployeeFilterDto, requesterRole: Role): Promise<{
        message: string;
        data: {
            employees: (import("mongoose").FlattenMaps<import("./schemas/employee.schema").EmployeeDocument> & {
                _id: import("mongoose").Types.ObjectId;
            })[];
            pagination: {
                total: number;
                page: number;
                limit: number;
                totalPages: number;
            };
        };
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
    getMyProfile(userId: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/employee.schema").EmployeeDocument> & import("./schemas/employee.schema").Employee & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    findOne(id: string, requesterRole: Role): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/employee.schema").EmployeeDocument> & import("./schemas/employee.schema").Employee & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    update(id: string, dto: UpdateEmployeeDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/employee.schema").EmployeeDocument> & import("./schemas/employee.schema").Employee & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    updateSalary(id: string, dto: UpdateSalaryDto): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/employee.schema").EmployeeDocument> & import("./schemas/employee.schema").Employee & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    remove(id: string): Promise<{
        message: string;
    }>;
}
