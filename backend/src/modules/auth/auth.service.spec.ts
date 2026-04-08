import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { User } from './schemas/user.schema';
import * as bcrypt from 'bcrypt';

const mockUserModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  create: jest.fn(),
};

const mockJwtService = {
  signAsync: jest.fn().mockResolvedValue('mock-token'),
  verify: jest.fn(),
};

const mockConfigService = {
  get: jest.fn().mockReturnValue('mock-secret'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should throw ConflictException if email already exists', async () => {
      mockUserModel.findOne.mockResolvedValue({ email: 'existing@example.com' });
      await expect(
        service.register({ email: 'existing@example.com', password: 'pass', firstName: 'A', lastName: 'B' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should register a new user and return tokens', async () => {
      mockUserModel.findOne.mockResolvedValue(null);
      const mockUser = {
        _id: 'user-id',
        email: 'new@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'employee',
        toObject: () => ({ _id: 'user-id', email: 'new@example.com' }),
      };
      mockUserModel.create.mockResolvedValue(mockUser);
      mockUserModel.findByIdAndUpdate.mockResolvedValue(mockUser);

      const result = await service.register({
        email: 'new@example.com',
        password: 'Test@1234',
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result.message).toBe('Registration successful');
      expect(result.data.accessToken).toBe('mock-token');
      expect(result.data.refreshToken).toBe('mock-token');
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException for non-existent user', async () => {
      mockUserModel.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
      await expect(
        service.login({ email: 'nobody@example.com', password: 'pass' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      const hashedPassword = await bcrypt.hash('correctpass', 10);
      mockUserModel.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'id',
          email: 'user@example.com',
          password: hashedPassword,
          isActive: true,
          toObject: () => ({}),
        }),
      });

      await expect(
        service.login({ email: 'user@example.com', password: 'wrongpass' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should login successfully with correct credentials', async () => {
      const hashedPassword = await bcrypt.hash('correct', 10);
      const mockUser = {
        _id: 'user-id',
        email: 'user@example.com',
        password: hashedPassword,
        isActive: true,
        role: 'employee',
        toObject: () => ({ _id: 'user-id', email: 'user@example.com' }),
      };
      mockUserModel.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(mockUser) });
      mockUserModel.findByIdAndUpdate.mockResolvedValue(mockUser);

      const result = await service.login({ email: 'user@example.com', password: 'correct' });

      expect(result.message).toBe('Login successful');
      expect(result.data.accessToken).toBeDefined();
    });

    it('should throw UnauthorizedException for inactive account', async () => {
      const hashedPassword = await bcrypt.hash('correct', 10);
      mockUserModel.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'id',
          email: 'user@example.com',
          password: hashedPassword,
          isActive: false,
        }),
      });

      await expect(
        service.login({ email: 'user@example.com', password: 'correct' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should clear refresh token and return success', async () => {
      mockUserModel.findByIdAndUpdate.mockResolvedValue({});
      const result = await service.logout('user-id');
      expect(result.message).toBe('Logged out successfully');
      expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith('user-id', { refreshToken: null });
    });
  });

  describe('changePassword', () => {
    it('should throw BadRequestException if user not found', async () => {
      mockUserModel.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
      await expect(
        service.changePassword('user-id', { currentPassword: 'old', newPassword: 'new' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if current password is wrong', async () => {
      const hashedPassword = await bcrypt.hash('currentpass', 10);
      mockUserModel.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ password: hashedPassword }),
      });

      await expect(
        service.changePassword('user-id', { currentPassword: 'wrong', newPassword: 'new' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should change password successfully', async () => {
      const hashedPassword = await bcrypt.hash('currentpass', 10);
      mockUserModel.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue({ password: hashedPassword }),
      });
      mockUserModel.findByIdAndUpdate.mockResolvedValue({});

      const result = await service.changePassword('user-id', {
        currentPassword: 'currentpass',
        newPassword: 'newpass',
      });
      expect(result.message).toBe('Password changed successfully');
    });
  });

  describe('validateUser', () => {
    it('should return null for invalid credentials', async () => {
      mockUserModel.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
      const result = await service.validateUser('nobody@example.com', 'pass');
      expect(result).toBeNull();
    });

    it('should return user for valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('correct', 10);
      const mockUser = { _id: 'id', email: 'user@example.com', password: hashedPassword };
      mockUserModel.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(mockUser) });
      const result = await service.validateUser('user@example.com', 'correct');
      expect(result).toEqual(mockUser);
    });
  });
});
