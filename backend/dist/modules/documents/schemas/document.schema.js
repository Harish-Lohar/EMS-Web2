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
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmsDocumentSchema = exports.EmsDocument = exports.DocumentType = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
var DocumentType;
(function (DocumentType) {
    DocumentType["AADHAR"] = "aadhar";
    DocumentType["PAN"] = "pan";
    DocumentType["PASSPORT"] = "passport";
    DocumentType["OFFER_LETTER"] = "offer_letter";
    DocumentType["APPOINTMENT_LETTER"] = "appointment_letter";
    DocumentType["SALARY_SLIP"] = "salary_slip";
    DocumentType["EXPERIENCE_LETTER"] = "experience_letter";
    DocumentType["RELIEVING_LETTER"] = "relieving_letter";
    DocumentType["EDUCATION_CERTIFICATE"] = "education_certificate";
    DocumentType["OTHER"] = "other";
})(DocumentType || (exports.DocumentType = DocumentType = {}));
let EmsDocument = class EmsDocument {
};
exports.EmsDocument = EmsDocument;
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'Employee', required: true, index: true }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], EmsDocument.prototype, "employeeId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], EmsDocument.prototype, "name", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: Object.values(DocumentType), required: true, index: true }),
    __metadata("design:type", String)
], EmsDocument.prototype, "type", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], EmsDocument.prototype, "fileUrl", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], EmsDocument.prototype, "publicId", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], EmsDocument.prototype, "mimeType", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], EmsDocument.prototype, "fileSize", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], EmsDocument.prototype, "description", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: false }),
    __metadata("design:type", Boolean)
], EmsDocument.prototype, "isVerified", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'User' }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], EmsDocument.prototype, "verifiedBy", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], EmsDocument.prototype, "verifiedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: 'User', required: true }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], EmsDocument.prototype, "uploadedBy", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: true }),
    __metadata("design:type", Boolean)
], EmsDocument.prototype, "isActive", void 0);
exports.EmsDocument = EmsDocument = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true, collection: 'documents' })
], EmsDocument);
exports.EmsDocumentSchema = mongoose_1.SchemaFactory.createForClass(EmsDocument);
exports.EmsDocumentSchema.index({ employeeId: 1, type: 1 });
//# sourceMappingURL=document.schema.js.map