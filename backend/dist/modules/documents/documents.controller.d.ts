import { DocumentsService } from './documents.service';
import { DocumentType } from './schemas/document.schema';
declare class UploadDocumentDto {
    type: DocumentType;
    name: string;
    employeeId: string;
    description?: string;
}
export declare class DocumentsController {
    private readonly documentsService;
    constructor(documentsService: DocumentsService);
    upload(file: Express.Multer.File, dto: UploadDocumentDto, uploadedBy: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/document.schema").EmsDocumentDocument> & import("./schemas/document.schema").EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    getDocuments(employeeId: string, type: DocumentType): Promise<{
        message: string;
        data: Omit<Omit<import("mongoose").Document<unknown, {}, import("./schemas/document.schema").EmsDocumentDocument> & import("./schemas/document.schema").EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        }, never>, never>[];
    }>;
    myDocuments(user: any, type: DocumentType): Promise<{
        message: string;
        data: Omit<Omit<import("mongoose").Document<unknown, {}, import("./schemas/document.schema").EmsDocumentDocument> & import("./schemas/document.schema").EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        }, never>, never>[];
    }>;
    download(id: string, user: any): Promise<{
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
    verify(id: string, verifiedBy: string): Promise<{
        message: string;
        data: import("mongoose").Document<unknown, {}, import("./schemas/document.schema").EmsDocumentDocument> & import("./schemas/document.schema").EmsDocument & import("mongoose").Document<any, any, any> & {
            _id: import("mongoose").Types.ObjectId;
        };
    }>;
    delete(id: string): Promise<{
        message: string;
    }>;
}
export {};
