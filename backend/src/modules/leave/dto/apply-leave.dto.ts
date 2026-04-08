import {
  IsString,
  IsDateString,
  IsBoolean,
  IsOptional,
  IsMongoId,
  IsNotEmpty,
  MinLength,
  IsEnum,
  Min,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApplyLeaveDto {
  @ApiProperty({ description: 'Leave type ID (MongoDB ObjectId)' })
  @IsMongoId()
  @IsNotEmpty()
  leaveTypeId: string;

  @ApiProperty({ example: '2024-06-01', description: 'Start date (YYYY-MM-DD)' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: '2024-06-05', description: 'End date (YYYY-MM-DD)' })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ default: false, description: 'Half day leave' })
  @IsOptional()
  @IsBoolean()
  halfDay?: boolean;

  @ApiPropertyOptional({ enum: ['FIRST_HALF', 'SECOND_HALF'] })
  @IsOptional()
  @IsEnum(['FIRST_HALF', 'SECOND_HALF'])
  halfDayType?: string;

  @ApiProperty({
    example: 'Attending a family function out of town',
    description: 'Reason for leave (min 10 characters)',
  })
  @IsString()
  @MinLength(10)
  reason: string;

  @ApiPropertyOptional({ default: false, description: 'Mark as emergency leave' })
  @IsOptional()
  @IsBoolean()
  isEmergency?: boolean;

  @ApiPropertyOptional({ description: 'Attachment URL or file path' })
  @IsOptional()
  @IsString()
  attachment?: string;
}
