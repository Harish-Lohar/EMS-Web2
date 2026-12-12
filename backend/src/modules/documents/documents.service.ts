import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import {
  S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { EmsDocument, EmsDocumentDocument, DocumentType } from './schemas/document.schema';

@Injectable()
export class DocumentsService {
  private s3Client: S3Client;
  private readonly storageProvider: string;

  constructor(
    @InjectModel(EmsDocument.name) private documentModel: Model<EmsDocumentDocument>,
    private configService: ConfigService,
  ) {
    this.storageProvider = this.configService.get('cloudinary.storageProvider', 'cloudinary');

    if (this.storageProvider === 'cloudinary') {
      cloudinary.config({
        cloud_name: this.configService.get('cloudinary.cloudName'),
        api_key: this.configService.get('cloudinary.apiKey'),
        api_secret: this.configService.get('cloudinary.apiSecret'),
      });
    } else {
      this.s3Client = new S3Client({
        region: this.configService.get('cloudinary.awsRegion'),
        credentials: {
          accessKeyId: this.configService.get('cloudinary.awsAccessKey'),
          secretAccessKey: this.configService.get('cloudinary.awsSecretKey'),
        },
      });
    }
  }

  async uploadDocument(
    file: Express.Multer.File,
    employeeId: string,
    type: DocumentType,
    name: string,
    description: string,
    uploadedBy: string,
  ) {
    let fileUrl: string;
    let publicId: string;

    if (this.storageProvider === 'cloudinary') {
      const result = await new Promise<any>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `ems/documents/${employeeId}`, resource_type: 'auto' },
          (error, result) => (error ? reject(error) : resolve(result)),
        );
        stream.end(file.buffer);
      });
      fileUrl = result.secure_url;
      publicId = result.public_id;
    } else {
      const key = `ems/documents/${employeeId}/${Date.now()}-${file.originalname}`;
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.configService.get('cloudinary.awsBucket'),
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
      publicId = key;
      fileUrl = `https://${this.configService.get('cloudinary.awsBucket')}.s3.amazonaws.com/${key}`;
    }

    const document = await this.documentModel.create({
      employeeId: new Types.ObjectId(employeeId),
      name,
      type,
      fileUrl,
      publicId,
      mimeType: file.mimetype,
      fileSize: file.size,
      description,
      uploadedBy: new Types.ObjectId(uploadedBy),
    });

    return { message: 'Document uploaded successfully', data: document };
  }

  async getDocuments(employeeId: string, type?: DocumentType) {
    const query: any = { employeeId: new Types.ObjectId(employeeId), isActive: true };
    if (type) query.type = type;
    const documents = await this.documentModel
      .find(query)
      .populate('uploadedBy', 'firstName lastName')
      .populate('verifiedBy', 'firstName lastName')
      .sort({ createdAt: -1 });
    return { message: 'Documents fetched', data: documents };
  }

  async getSignedDownloadUrl(documentId: string, requestingUserId: string, requestingUserRole: string, requestingUserEmployeeId?: string) {
    const document = await this.documentModel.findById(documentId);
    if (!document) throw new NotFoundException('Document not found');

    // Check access: admin/hr can see all, employee can see own documents
    const isOwner = requestingUserEmployeeId
      ? document.employeeId.toString() === requestingUserEmployeeId
      : false;

    if (requestingUserRole !== 'admin' && requestingUserRole !== 'hr' && !isOwner) {
      throw new ForbiddenException('Access denied');
    }

    if (this.storageProvider === 's3') {
      const url = await getSignedUrl(
        this.s3Client,
        new GetObjectCommand({
          Bucket: this.configService.get('cloudinary.awsBucket'),
          Key: document.publicId,
        }),
        { expiresIn: 3600 },
      );
      return { message: 'Signed URL generated', data: { url, expiresIn: 3600 } };
    }

    return { message: 'Document URL', data: { url: document.fileUrl } };
  }

  async verifyDocument(documentId: string, verifiedBy: string) {
    const document = await this.documentModel.findByIdAndUpdate(
      documentId,
      { isVerified: true, verifiedBy: new Types.ObjectId(verifiedBy), verifiedAt: new Date() },
      { new: true },
    );
    if (!document) throw new NotFoundException('Document not found');
    return { message: 'Document verified', data: document };
  }

  async deleteDocument(documentId: string) {
    const document = await this.documentModel.findById(documentId);
    if (!document) throw new NotFoundException('Document not found');

    if (this.storageProvider === 'cloudinary' && document.publicId) {
      await cloudinary.uploader.destroy(document.publicId);
    } else if (this.storageProvider === 's3' && document.publicId) {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.configService.get('cloudinary.awsBucket'),
          Key: document.publicId,
        }),
      );
    }

    await this.documentModel.findByIdAndUpdate(documentId, { isActive: false });
    return { message: 'Document deleted' };
  }
}
