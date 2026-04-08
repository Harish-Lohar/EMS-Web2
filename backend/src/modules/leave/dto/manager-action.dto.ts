import { IsString, IsOptional, IsMongoId, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ManagerActionDto {
  @ApiPropertyOptional({ description: 'Optional comment from manager' })
  @IsOptional()
  @IsString()
  comment?: string;
}

export class ManagerModificationDto {
  @ApiProperty({ description: 'Reason for requesting modification' })
  @IsString()
  @MinLength(5)
  comment: string;
}

export class CancelLeaveDto {
  @ApiPropertyOptional({ description: 'Reason for cancellation' })
  @IsOptional()
  @IsString()
  reason?: string;
}
