import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, IsDateString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HolidaysService } from './holidays.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class CreateHolidayDto {
  @ApiProperty() @IsString() name: string;
  @ApiProperty() @IsDateString() date: string;
  @ApiPropertyOptional({ enum: ['national', 'regional', 'optional'] })
  @IsOptional() @IsEnum(['national', 'regional', 'optional']) type?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
}

@ApiTags('Holidays')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('holidays')
export class HolidaysController {
  constructor(private readonly holidaysService: HolidaysService) {}

  @Post()
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Create a holiday' })
  create(@Body() dto: CreateHolidayDto, @CurrentUser() user: any) {
    return this.holidaysService.create(dto, user._id);
  }

  @Get()
  @ApiOperation({ summary: 'Get holidays by year' })
  findAll(@Query('year') year: number) {
    return this.holidaysService.findAll(year);
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Update a holiday' })
  update(@Param('id') id: string, @Body() dto: Partial<CreateHolidayDto>, @CurrentUser() user: any) {
    return this.holidaysService.update(id, dto, user._id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete a holiday' })
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.holidaysService.remove(id, user._id);
  }
}
