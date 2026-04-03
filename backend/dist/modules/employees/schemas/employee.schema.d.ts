import { Document, Types } from 'mongoose';
export type EmployeeDocument = Employee & Document;
export declare enum EmploymentType {
    FULL_TIME = "full_time",
    PART_TIME = "part_time",
    CONTRACT = "contract",
    INTERN = "intern"
}
export declare enum EmploymentStatus {
    ACTIVE = "active",
    INACTIVE = "inactive",
    ON_LEAVE = "on_leave",
    RESIGNED = "resigned",
    TERMINATED = "terminated"
}
declare class Address {
    street: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
}
declare class EmergencyContact {
    name: string;
    relationship: string;
    phone: string;
}
declare class BankDetails {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    accountHolderName: string;
}
declare class SalaryStructure {
    basic: number;
    hra: number;
    conveyanceAllowance: number;
    medicalAllowance: number;
    specialAllowance: number;
    pf: number;
    esi: number;
    tds: number;
    grossSalary: number;
    netSalary: number;
    ctc: number;
}
export declare class Employee {
    employeeId: string;
    userId: Types.ObjectId;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth: Date;
    gender: string;
    avatar: string;
    address: Address;
    emergencyContact: EmergencyContact;
    aadharNumber: string;
    panNumber: string;
    passportNumber: string;
    department: string;
    designation: string;
    reportingManager: Types.ObjectId;
    dateOfJoining: Date;
    dateOfLeaving: Date;
    employmentType: EmploymentType;
    status: EmploymentStatus;
    workLocation: string;
    totalLeaveBalance: number;
    salaryStructure: SalaryStructure;
    bankDetails: BankDetails;
    isProbation: boolean;
    probationEndDate: Date;
    addedBy: Types.ObjectId;
}
export declare const EmployeeSchema: import("mongoose").Schema<Employee, import("mongoose").Model<Employee, any, any, any, Document<unknown, any, Employee> & Employee & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Employee, Document<unknown, {}, import("mongoose").FlatRecord<Employee>> & import("mongoose").FlatRecord<Employee> & {
    _id: Types.ObjectId;
}>;
export {};
