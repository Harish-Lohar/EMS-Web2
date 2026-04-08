import { IsString, IsOptional, IsMongoId, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class HrActionDto {
  @ApiPropertyOptional({ description: 'Optional comment from HR' })
  @IsOptional()
  @IsString()
  comment?: string;
}

export class HrConvertToUnpaidDto {
  @ApiProperty({ description: 'Reason for converting to unpaid leave' })
  @IsString()
  @MinLength(5)
  comment: string;
}

export class HrModifyLeaveTypeDto {
  @ApiProperty({ description: 'New leave type ID' })
  @IsMongoId()
  newLeaveTypeId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comment?: string;
}

export class AdminOverrideDto {
  @ApiProperty({ description: 'Final status to set', example: 'APPROVED' })
  @IsString()
  status: string;

  @ApiProperty({ description: 'Reason for admin override' })
  @IsString()
  @MinLength(5)
  comment: string;
}
