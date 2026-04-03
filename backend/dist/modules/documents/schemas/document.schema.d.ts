import { Document, Types } from 'mongoose';
export type EmsDocumentDocument = EmsDocument & Document;
export declare enum DocumentType {
    AADHAR = "aadhar",
    PAN = "pan",
    PASSPORT = "passport",
    OFFER_LETTER = "offer_letter",
    APPOINTMENT_LETTER = "appointment_letter",
    SALARY_SLIP = "salary_slip",
    EXPERIENCE_LETTER = "experience_letter",
    RELIEVING_LETTER = "relieving_letter",
    EDUCATION_CERTIFICATE = "education_certificate",
    OTHER = "other"
}
export declare class EmsDocument {
    employeeId: Types.ObjectId;
    name: string;
    type: DocumentType;
    fileUrl: string;
    publicId: string;
    mimeType: string;
    fileSize: number;
    description: string;
    isVerified: boolean;
    verifiedBy: Types.ObjectId;
    verifiedAt: Date;
    uploadedBy: Types.ObjectId;
    isActive: boolean;
}
export declare const EmsDocumentSchema: import("mongoose").Schema<EmsDocument, import("mongoose").Model<EmsDocument, any, any, any, Document<unknown, any, EmsDocument> & EmsDocument & {
    _id: Types.ObjectId;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, EmsDocument, Document<unknown, {}, import("mongoose").FlatRecord<EmsDocument>> & import("mongoose").FlatRecord<EmsDocument> & {
    _id: Types.ObjectId;
}>;
