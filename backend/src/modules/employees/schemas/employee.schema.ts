import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type EmployeeDocument = Employee & Document;

export enum EmploymentType {
  FULL_TIME = 'full_time',
  PART_TIME = 'part_time',
  CONTRACT = 'contract',
  INTERN = 'intern',
}

export enum EmploymentStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ON_LEAVE = 'on_leave',
  RESIGNED = 'resigned',
  TERMINATED = 'terminated',
}

class Address {
  @Prop() street: string;
  @Prop() city: string;
  @Prop() state: string;
  @Prop() country: string;
  @Prop() pincode: string;
}

class EmergencyContact {
  @Prop() name: string;
  @Prop() relationship: string;
  @Prop() phone: string;
}

class BankDetails {
  @Prop() bankName: string;
  @Prop() accountNumber: string;
  @Prop() ifscCode: string;
  @Prop() accountHolderName: string;
}

class SalaryStructure {
  @Prop({ required: true }) basic: number;
  @Prop({ default: 0 }) hra: number;
  @Prop({ default: 0 }) conveyanceAllowance: number;
  @Prop({ default: 0 }) medicalAllowance: number;
  @Prop({ default: 0 }) specialAllowance: number;
  @Prop({ default: 0 }) pf: number;       // Provident Fund (deduction)
  @Prop({ default: true }) pfEnabled: boolean;  // Admin toggle for PF
  @Prop({ default: 0 }) esi: number;      // ESI deduction
  @Prop({ default: true }) esiEnabled: boolean; // Admin toggle for ESI
  @Prop({ default: 0 }) tds: number;      // TDS deduction
  @Prop({ default: true }) tdsEnabled: boolean; // Admin toggle for TDS
  @Prop({ default: 0 }) grossSalary: number;
  @Prop({ default: 0 }) netSalary: number;
  @Prop({ default: 0 }) ctc: number;      // Cost to company (annual)
}

@Schema({ timestamps: true, collection: 'employees' })
export class Employee {
  // Auto-generated employee ID (e.g. EMS-2024-001)
  @Prop({ required: true, unique: true, index: true })
  employeeId: string;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  userId: Types.ObjectId;

  // Personal details
  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ required: true, unique: true, lowercase: true, index: true })
  email: string;

  @Prop()
  phone: string;

  @Prop()
  dateOfBirth: Date;

  @Prop({ enum: ['male', 'female', 'other'] })
  gender: string;

  @Prop()
  avatar: string;

  @Prop({ type: Address })
  address: Address;

  @Prop({ type: EmergencyContact })
  emergencyContact: EmergencyContact;

  // Government IDs
  @Prop() aadharNumber: string;
  @Prop() panNumber: string;
  @Prop() passportNumber: string;

  // Job details
  @Prop({ required: true, index: true })
  department: string;

  @Prop({ required: true })
  designation: string;

  @Prop({ type: Types.ObjectId, ref: 'Employee' })
  reportingManager: Types.ObjectId;

  @Prop({ required: true })
  dateOfJoining: Date;

  @Prop()
  dateOfLeaving: Date;

  @Prop({ enum: Object.values(EmploymentType), default: EmploymentType.FULL_TIME })
  employmentType: EmploymentType;

  @Prop({
    enum: Object.values(EmploymentStatus),
    default: EmploymentStatus.ACTIVE,
    index: true,
  })
  status: EmploymentStatus;

  @Prop()
  workLocation: string;

  @Prop({ default: 0 })
  totalLeaveBalance: number;

  // Salary
  @Prop({ type: SalaryStructure })
  salaryStructure: SalaryStructure;

  // Bank details
  @Prop({ type: BankDetails })
  bankDetails: BankDetails;

  // Probation
  @Prop({ default: false })
  isProbation: boolean;

  @Prop()
  probationEndDate: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  addedBy: Types.ObjectId;
}

export const EmployeeSchema = SchemaFactory.createForClass(Employee);

EmployeeSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

EmployeeSchema.index({ department: 1, status: 1 });
EmployeeSchema.index({ employeeId: 1 }, { unique: true });
EmployeeSchema.index({ dateOfJoining: -1 });
