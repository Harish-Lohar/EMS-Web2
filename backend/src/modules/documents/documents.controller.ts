import {
  Controller, Get, Post, Delete, Body, Query, Param, UseGuards,
  UploadedFile, UseInterceptors, ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentsService } from './documents.service';
import { DocumentType } from './schemas/document.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles, Role } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class UploadDocumentDto {
  @ApiProperty({ enum: DocumentType }) @IsEnum(DocumentType) type: DocumentType;
  @ApiProperty() @IsString() name: string;
  @ApiProperty() @IsString() employeeId: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
}

@ApiTags('Documents')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseGuards(RolesGuard)
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
    fileFilter: (_, file, cb) => {
      const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      cb(null, allowed.includes(file.mimetype));
    },
  }))
  @ApiOperation({ summary: 'Upload an employee document' })
  @ApiConsumes('multipart/form-data')
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadDocumentDto,
    @CurrentUser() user: any,
  ) {
    // Non-admin/HR users can only upload to their own employee record
    const isAdminOrHr = user.role === 'admin' || user.role === 'hr';
    const employeeId = isAdminOrHr ? dto.employeeId : (user.employeeId?.toString() || dto.employeeId);

    if (!isAdminOrHr && user.employeeId?.toString() !== dto.employeeId) {
      throw new ForbiddenException('You can only upload documents for your own record');
    }

    return this.documentsService.uploadDocument(
      file, employeeId, dto.type, dto.name, dto.description, user._id,
    );
  }

  @Get('employee/:employeeId')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Get documents for an employee' })
  getDocuments(
    @Param('employeeId') employeeId: string,
    @Query('type') type: DocumentType,
  ) {
    return this.documentsService.getDocuments(employeeId, type);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my documents' })
  myDocuments(@CurrentUser() user: any, @Query('type') type: DocumentType) {
    return this.documentsService.getDocuments(user.employeeId?.toString() || user._id, type);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Get signed download URL' })
  download(@Param('id') id: string, @CurrentUser() user: any) {
    return this.documentsService.getSignedDownloadUrl(id, user._id, user.role, user.employeeId?.toString());
  }

  @Post(':id/verify')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Verify a document (Admin, HR)' })
  verify(@Param('id') id: string, @CurrentUser('_id') verifiedBy: string) {
    return this.documentsService.verifyDocument(id, verifiedBy);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.HR)
  @ApiOperation({ summary: 'Delete a document' })
  delete(@Param('id') id: string) {
    return this.documentsService.deleteDocument(id);
  }
}
