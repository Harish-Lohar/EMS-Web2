import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { DocumentType } from './schemas/document.schema';

const mockDocumentsService = {
  uploadDocument: jest.fn(),
  getDocuments: jest.fn(),
  getSignedDownloadUrl: jest.fn(),
  verifyDocument: jest.fn(),
  deleteDocument: jest.fn(),
};

const mockUser = { _id: 'user-id', employeeId: 'emp-obj-id', role: 'hr' };

describe('DocumentsController', () => {
  let controller: DocumentsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentsController],
      providers: [{ provide: DocumentsService, useValue: mockDocumentsService }],
    }).compile();

    controller = module.get<DocumentsController>(DocumentsController);
    jest.clearAllMocks();
  });

  describe('upload', () => {
    it('should upload a document for own record as employee', async () => {
      const file = { buffer: Buffer.from('pdf'), mimetype: 'application/pdf', size: 3, originalname: 'test.pdf' } as any;
      const dto = { type: DocumentType.OFFER_LETTER, name: 'Offer Letter', employeeId: 'emp-obj-id', description: 'Signed offer' };
      mockDocumentsService.uploadDocument.mockResolvedValue({ message: 'Document uploaded successfully' });

      const result = await controller.upload(file, dto as any, mockUser);

      expect(mockDocumentsService.uploadDocument).toHaveBeenCalledWith(
        file, 'emp-obj-id', DocumentType.OFFER_LETTER, 'Offer Letter', 'Signed offer', 'user-id',
      );
      expect(result.message).toBe('Document uploaded successfully');
    });
  });

  describe('getDocuments', () => {
    it('should return documents for an employee', async () => {
      mockDocumentsService.getDocuments.mockResolvedValue({ data: [] });

      await controller.getDocuments('emp-id', DocumentType.OFFER_LETTER);

      expect(mockDocumentsService.getDocuments).toHaveBeenCalledWith('emp-id', DocumentType.OFFER_LETTER);
    });
  });

  describe('myDocuments', () => {
    it('should return documents for the current user', async () => {
      mockDocumentsService.getDocuments.mockResolvedValue({ data: [] });

      await controller.myDocuments(mockUser, undefined);

      expect(mockDocumentsService.getDocuments).toHaveBeenCalledWith('emp-obj-id', undefined);
    });
  });

  describe('download', () => {
    it('should return signed download URL', async () => {
      mockDocumentsService.getSignedDownloadUrl.mockResolvedValue({ data: { url: 'https://cdn.example.com/doc.pdf' } });

      const result = await controller.download('doc-id', mockUser);

      expect(mockDocumentsService.getSignedDownloadUrl).toHaveBeenCalledWith('doc-id', 'user-id', 'hr', 'emp-obj-id');
      expect(result.data.url).toBeDefined();
    });
  });

  describe('verify', () => {
    it('should verify a document', async () => {
      mockDocumentsService.verifyDocument.mockResolvedValue({ message: 'Document verified' });

      const result = await controller.verify('doc-id', 'verifier-id');

      expect(mockDocumentsService.verifyDocument).toHaveBeenCalledWith('doc-id', 'verifier-id');
      expect(result.message).toBe('Document verified');
    });
  });

  describe('delete', () => {
    it('should delete a document', async () => {
      mockDocumentsService.deleteDocument.mockResolvedValue({ message: 'Document deleted' });

      const result = await controller.delete('doc-id');

      expect(mockDocumentsService.deleteDocument).toHaveBeenCalledWith('doc-id');
      expect(result.message).toBe('Document deleted');
    });
  });
});
