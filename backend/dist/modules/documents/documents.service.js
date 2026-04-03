"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const config_1 = require("@nestjs/config");
const cloudinary_1 = require("cloudinary");
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const document_schema_1 = require("./schemas/document.schema");
let DocumentsService = class DocumentsService {
    constructor(documentModel, configService) {
        this.documentModel = documentModel;
        this.configService = configService;
        this.storageProvider = this.configService.get('cloudinary.storageProvider', 'cloudinary');
        if (this.storageProvider === 'cloudinary') {
            cloudinary_1.v2.config({
                cloud_name: this.configService.get('cloudinary.cloudName'),
                api_key: this.configService.get('cloudinary.apiKey'),
                api_secret: this.configService.get('cloudinary.apiSecret'),
            });
        }
        else {
            this.s3Client = new client_s3_1.S3Client({
                region: this.configService.get('cloudinary.awsRegion'),
                credentials: {
                    accessKeyId: this.configService.get('cloudinary.awsAccessKey'),
                    secretAccessKey: this.configService.get('cloudinary.awsSecretKey'),
                },
            });
        }
    }
    async uploadDocument(file, employeeId, type, name, description, uploadedBy) {
        let fileUrl;
        let publicId;
        if (this.storageProvider === 'cloudinary') {
            const result = await new Promise((resolve, reject) => {
                const stream = cloudinary_1.v2.uploader.upload_stream({ folder: `ems/documents/${employeeId}`, resource_type: 'auto' }, (error, result) => (error ? reject(error) : resolve(result)));
                stream.end(file.buffer);
            });
            fileUrl = result.secure_url;
            publicId = result.public_id;
        }
        else {
            const key = `ems/documents/${employeeId}/${Date.now()}-${file.originalname}`;
            await this.s3Client.send(new client_s3_1.PutObjectCommand({
                Bucket: this.configService.get('cloudinary.awsBucket'),
                Key: key,
                Body: file.buffer,
                ContentType: file.mimetype,
            }));
            publicId = key;
            fileUrl = `https://${this.configService.get('cloudinary.awsBucket')}.s3.amazonaws.com/${key}`;
        }
        const document = await this.documentModel.create({
            employeeId: new mongoose_2.Types.ObjectId(employeeId),
            name,
            type,
            fileUrl,
            publicId,
            mimeType: file.mimetype,
            fileSize: file.size,
            description,
            uploadedBy: new mongoose_2.Types.ObjectId(uploadedBy),
        });
        return { message: 'Document uploaded successfully', data: document };
    }
    async getDocuments(employeeId, type) {
        const query = { employeeId: new mongoose_2.Types.ObjectId(employeeId), isActive: true };
        if (type)
            query.type = type;
        const documents = await this.documentModel
            .find(query)
            .populate('uploadedBy', 'firstName lastName')
            .populate('verifiedBy', 'firstName lastName')
            .sort({ createdAt: -1 });
        return { message: 'Documents fetched', data: documents };
    }
    async getSignedDownloadUrl(documentId, requestingUserId, requestingUserRole) {
        const document = await this.documentModel.findById(documentId);
        if (!document)
            throw new common_1.NotFoundException('Document not found');
        if (requestingUserRole !== 'admin' &&
            requestingUserRole !== 'hr' &&
            document.uploadedBy.toString() !== requestingUserId) {
            throw new common_1.ForbiddenException('Access denied');
        }
        if (this.storageProvider === 's3') {
            const url = await (0, s3_request_presigner_1.getSignedUrl)(this.s3Client, new client_s3_1.GetObjectCommand({
                Bucket: this.configService.get('cloudinary.awsBucket'),
                Key: document.publicId,
            }), { expiresIn: 3600 });
            return { message: 'Signed URL generated', data: { url, expiresIn: 3600 } };
        }
        return { message: 'Document URL', data: { url: document.fileUrl } };
    }
    async verifyDocument(documentId, verifiedBy) {
        const document = await this.documentModel.findByIdAndUpdate(documentId, { isVerified: true, verifiedBy: new mongoose_2.Types.ObjectId(verifiedBy), verifiedAt: new Date() }, { new: true });
        if (!document)
            throw new common_1.NotFoundException('Document not found');
        return { message: 'Document verified', data: document };
    }
    async deleteDocument(documentId) {
        const document = await this.documentModel.findById(documentId);
        if (!document)
            throw new common_1.NotFoundException('Document not found');
        if (this.storageProvider === 'cloudinary' && document.publicId) {
            await cloudinary_1.v2.uploader.destroy(document.publicId);
        }
        else if (this.storageProvider === 's3' && document.publicId) {
            await this.s3Client.send(new client_s3_1.DeleteObjectCommand({
                Bucket: this.configService.get('cloudinary.awsBucket'),
                Key: document.publicId,
            }));
        }
        await this.documentModel.findByIdAndUpdate(documentId, { isActive: false });
        return { message: 'Document deleted' };
    }
};
exports.DocumentsService = DocumentsService;
exports.DocumentsService = DocumentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(document_schema_1.EmsDocument.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        config_1.ConfigService])
], DocumentsService);
//# sourceMappingURL=documents.service.js.map