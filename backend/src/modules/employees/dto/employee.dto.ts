import {
  IsString, IsEmail, IsOptional, IsEnum, IsDateString,
  IsNumber, Min, ValidateNested, IsObject, MinLength, IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { EmploymentType, EmploymentStatus } from '../schemas/employee.schema';
import { Role } from '../../../common/decorators/roles.decorator';

export class AddressDto {
  @ApiPropertyOptional() @IsOptional() @IsString() street?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() pincode?: string;
}

export class EmergencyContactDto {
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() relationship?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
}

export class BankDetailsDto {
  @ApiPropertyOptional() @IsOptional() @IsString() bankName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() accountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ifscCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() accountHolderName?: string;
}

export class SalaryStructureDto {
  @ApiProperty({ minimum: 0 }) @IsNumber() @Min(0) basic: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) hra?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) conveyanceAllowance?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) medicalAllowance?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) specialAllowance?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) pf?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() pfEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) esi?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() esiEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) tds?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() tdsEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) ctc?: number;
}

export class CreateEmployeeDto {
  @ApiProperty() @IsString() firstName: string;
  @ApiProperty() @IsString() lastName: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dateOfBirth?: string;
  @ApiPropertyOptional({ enum: ['male', 'female', 'other'] })
  @IsOptional() @IsEnum(['male', 'female', 'other']) gender?: string;
  @ApiProperty() @IsString() department: string;
  @ApiProperty() @IsString() designation: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reportingManager?: string;
  @ApiProperty() @IsDateString() dateOfJoining: string;
  @ApiPropertyOptional({ enum: EmploymentType })
  @IsOptional() @IsEnum(EmploymentType) employmentType?: EmploymentType;
  @ApiPropertyOptional() @IsOptional() @IsString() workLocation?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() aadharNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() panNumber?: string;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => AddressDto) address?: AddressDto;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => EmergencyContactDto) emergencyContact?: EmergencyContactDto;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => SalaryStructureDto) salaryStructure?: SalaryStructureDto;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => BankDetailsDto) bankDetails?: BankDetailsDto;
  @ApiPropertyOptional() @IsOptional() @IsString() userId?: string;
  @ApiPropertyOptional({ enum: Role, description: 'Role to assign to the created user account. Admin can assign any role; HR can only assign employee or manager.' })
  @IsOptional() @IsEnum(Role) role?: Role;
  @ApiPropertyOptional({ description: 'Initial login password. If omitted, a temporary password is auto-generated and returned in the response.' })
  @IsOptional() @IsString() @MinLength(8) initialPassword?: string;
}

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {
  // Explicitly re-declare nested fields so @Type() decorators survive PartialType
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => SalaryStructureDto)
  salaryStructure?: SalaryStructureDto;

  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => EmergencyContactDto)
  emergencyContact?: EmergencyContactDto;

  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => BankDetailsDto)
  bankDetails?: BankDetailsDto;
}

export class UpdateSalaryDto {
  @ApiProperty() @ValidateNested() @Type(() => SalaryStructureDto) salaryStructure: SalaryStructureDto;
}

export class EmployeeFilterDto {
  @ApiPropertyOptional() @IsOptional() @IsString() department?: string;
  @ApiPropertyOptional({ enum: EmploymentStatus }) @IsOptional() @IsEnum(EmploymentStatus) status?: EmploymentStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() search?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) page?: number = 1;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(1) limit?: number = 10;
}
