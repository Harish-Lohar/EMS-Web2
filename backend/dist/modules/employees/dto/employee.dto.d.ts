import { EmploymentType, EmploymentStatus } from '../schemas/employee.schema';
import { Role } from '../../../common/decorators/roles.decorator';
export declare class AddressDto {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
}
export declare class EmergencyContactDto {
    name?: string;
    relationship?: string;
    phone?: string;
}
export declare class BankDetailsDto {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
}
export declare class SalaryStructureDto {
    basic: number;
    hra?: number;
    conveyanceAllowance?: number;
    medicalAllowance?: number;
    specialAllowance?: number;
    pf?: number;
    esi?: number;
    tds?: number;
    ctc?: number;
}
export declare class CreateEmployeeDto {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
    department: string;
    designation: string;
    reportingManager?: string;
    dateOfJoining: string;
    employmentType?: EmploymentType;
    workLocation?: string;
    aadharNumber?: string;
    panNumber?: string;
    address?: AddressDto;
    emergencyContact?: EmergencyContactDto;
    salaryStructure?: SalaryStructureDto;
    bankDetails?: BankDetailsDto;
    userId?: string;
    role?: Role;
    initialPassword?: string;
}
declare const UpdateEmployeeDto_base: import("@nestjs/common").Type<Partial<CreateEmployeeDto>>;
export declare class UpdateEmployeeDto extends UpdateEmployeeDto_base {
    salaryStructure?: SalaryStructureDto;
    address?: AddressDto;
    emergencyContact?: EmergencyContactDto;
    bankDetails?: BankDetailsDto;
}
export declare class UpdateSalaryDto {
    salaryStructure: SalaryStructureDto;
}
export declare class EmployeeFilterDto {
    department?: string;
    status?: EmploymentStatus;
    search?: string;
    page?: number;
    limit?: number;
}
export {};
