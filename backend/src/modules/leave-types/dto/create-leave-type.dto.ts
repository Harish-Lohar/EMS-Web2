import {
  IsString,
  IsNumber,
  IsBoolean,
  IsOptional,
  IsArray,
  IsEnum,
  Min,
  Max,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../../common/decorators/roles.decorator';

export class CreateLeaveTypeDto {
  @ApiProperty({ example: 'Annual Leave' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Regular annual vacation leave' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 21, description: 'Maximum days allowed per year' })
  @IsNumber()
  @Min(0)
  @Max(365)
  maxDaysPerYear: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  carryForward?: boolean;

  @ApiPropertyOptional({ default: 0, description: 'Max carry forward days' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  carryForwardLimit?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @ApiPropertyOptional({ type: [String], enum: Role })
  @IsOptional()
  @IsArray()
  @IsEnum(Role, { each: true })
  applicableRoles?: Role[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allowHalfDay?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minNoticeDays?: number;

  @ApiPropertyOptional({ default: '#4CAF50' })
  @IsOptional()
  @IsString()
  colorCode?: string;
}
