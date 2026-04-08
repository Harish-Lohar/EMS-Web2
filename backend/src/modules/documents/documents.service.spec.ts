import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { DocumentsService } from './documents.service';
import { EmsDocument } from './schemas/document.schema';
import { Types } from 'mongoose';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
      destroy: jest.fn().mockResolvedValue({}),
    },
  },
}));

const mockDocumentModel = {
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  create: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string, defaultValue?: any) => {
    const config: Record<string, any> = {
      'cloudinary.storageProvider': 'cloudinary',
      'cloudinary.cloudName': 'test-cloud',
      'cloudinary.apiKey': 'test-key',
      'cloudinary.apiSecret': 'test-secret',
    };
    return config[key] ?? defaultValue;
  }),
};

const uploaderId = new Types.ObjectId();
const employeeId = new Types.ObjectId();
const documentId = new Types.ObjectId();

const mockDocument = {
  _id: documentId,
  employeeId,
  name: 'Offer Letter',
  type: 'offer_letter',
  fileUrl: 'https://cloudinary.com/test/doc.pdf',
  publicId: 'ems/documents/emp-id/doc',
  uploadedBy: uploaderId,
  isActive: true,
};

describe('DocumentsService', () => {
  let service: DocumentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        { provide: getModelToken(EmsDocument.name), useValue: mockDocumentModel },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
    jest.clearAllMocks();
  });

  describe('getDocuments', () => {
    it('should return documents for an employee', async () => {
      const docs = [mockDocument];
      mockDocumentModel.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue(docs),
      });

      const result = await service.getDocuments(employeeId.toString());

      expect(result.message).toBe('Documents fetched');
      expect(result.data).toEqual(docs);
    });

    it('should filter by document type', async () => {
      mockDocumentModel.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([mockDocument]),
      });

      await service.getDocuments(employeeId.toString(), 'offer_letter' as any);

      expect(mockDocumentModel.find).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'offer_letter' }),
      );
    });
  });

  describe('verifyDocument', () => {
    it('should throw NotFoundException if document not found', async () => {
      mockDocumentModel.findByIdAndUpdate.mockResolvedValue(null);
      await expect(
        service.verifyDocument(documentId.toString(), uploaderId.toString()),
      ).rejects.toThrow(NotFoundException);
    });

    it('should verify document and return success', async () => {
      const verifiedDoc = { ...mockDocument, isVerified: true };
      mockDocumentModel.findByIdAndUpdate.mockResolvedValue(verifiedDoc);

      const result = await service.verifyDocument(documentId.toString(), uploaderId.toString());

      expect(result.message).toBe('Document verified');
      expect(result.data.isVerified).toBe(true);
    });
  });

  describe('getSignedDownloadUrl', () => {
    it('should throw NotFoundException if document not found', async () => {
      mockDocumentModel.findById.mockResolvedValue(null);
      await expect(
        service.getSignedDownloadUrl(documentId.toString(), uploaderId.toString(), 'admin'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for unauthorized access', async () => {
      const otherId = new Types.ObjectId();
      mockDocumentModel.findById.mockResolvedValue({
        ...mockDocument,
        uploadedBy: new Types.ObjectId(), // different uploader
      });

      await expect(
        service.getSignedDownloadUrl(documentId.toString(), otherId.toString(), 'employee'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should return document URL for cloudinary storage', async () => {
      mockDocumentModel.findById.mockResolvedValue(mockDocument);

      const result = await service.getSignedDownloadUrl(
        documentId.toString(),
        uploaderId.toString(),
        'admin',
      );

      expect(result.data.url).toBe(mockDocument.fileUrl);
    });
  });

  describe('deleteDocument', () => {
    it('should throw NotFoundException if document not found', async () => {
      mockDocumentModel.findById.mockResolvedValue(null);
      await expect(service.deleteDocument(documentId.toString())).rejects.toThrow(NotFoundException);
    });

    it('should soft-delete document and destroy cloudinary asset', async () => {
      const { v2: cloudinary } = require('cloudinary');
      mockDocumentModel.findById.mockResolvedValue(mockDocument);
      mockDocumentModel.findByIdAndUpdate.mockResolvedValue({});

      const result = await service.deleteDocument(documentId.toString());

      expect(result.message).toBe('Document deleted');
      expect(cloudinary.uploader.destroy).toHaveBeenCalledWith(mockDocument.publicId);
    });
  });
});
