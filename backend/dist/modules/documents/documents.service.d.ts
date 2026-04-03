import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { EmsDocument, EmsDocumentDocument, DocumentType } from './schemas/document.schema';
export declare class DocumentsService {
    private documentModel;
    private configService;
    private s3Client;
    private readonly storageProvider;
    constructor(documentModel: Model<EmsDocumentDocument>, configService: ConfigService);
    uploadDocument(file: Express.Multer.File, employeeId: string, type: DocumentType, name: string, description: string, uploadedBy: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, EmsDocumentDocument> & EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    getDocuments(employeeId: string, type?: DocumentType): Promise<{
        message: string;
        data: Omit<Omit<import("mongoose").Document<unknown, {}, EmsDocumentDocument> & EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        }, never>, never>[];
    }>;
    getSignedDownloadUrl(documentId: string, requestingUserId: string, requestingUserRole: string): Promise<{
        message: string;
        data: {
            url: string;
            expiresIn: number;
        };
    } | {
        message: string;
        data: {
            url: string;
            expiresIn?: undefined;
        };
    }>;
    verifyDocument(documentId: string, verifiedBy: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, EmsDocumentDocument> & EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: Types.ObjectId;
        };
    }>;
    deleteDocument(documentId: string): Promise<{
        message: string;
    }>;
}
