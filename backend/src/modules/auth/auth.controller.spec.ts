import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';

const mockAuthService = {
  register: jest.fn(),
  login: jest.fn(),
  refreshTokens: jest.fn(),
  logout: jest.fn(),
  getProfile: jest.fn(),
  changePassword: jest.fn(),
  forgotPassword: jest.fn(),
  resetPassword: jest.fn(),
};

const mockConfigService = { get: jest.fn() };

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should call authService.register and return result', async () => {
      const dto = { firstName: 'John', lastName: 'Doe', email: 'j@e.com', password: 'Test@1' };
      const expected = { message: 'Registration successful', data: { accessToken: 'tok' } };
      mockAuthService.register.mockResolvedValue(expected);

      const result = await controller.register(dto as any);

      expect(mockAuthService.register).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('login', () => {
    it('should call authService.login and return tokens', async () => {
      const dto = { email: 'j@e.com', password: 'pass' };
      const expected = { message: 'Login successful', data: { accessToken: 'tok' } };
      mockAuthService.login.mockResolvedValue(expected);

      const result = await controller.login(dto as any);

      expect(mockAuthService.login).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expected);
    });
  });

  describe('refresh', () => {
    it('should call authService.refreshTokens', async () => {
      const dto = { refreshToken: 'ref-tok' };
      mockAuthService.refreshTokens.mockResolvedValue({ data: { accessToken: 'new' } });

      await controller.refresh(dto as any);

      expect(mockAuthService.refreshTokens).toHaveBeenCalledWith(dto);
    });
  });

  describe('logout', () => {
    it('should call authService.logout with userId', async () => {
      mockAuthService.logout.mockResolvedValue({ message: 'Logged out successfully' });

      const result = await controller.logout('user-id');

      expect(mockAuthService.logout).toHaveBeenCalledWith('user-id');
      expect(result.message).toBe('Logged out successfully');
    });
  });

  describe('profile', () => {
    it('should call authService.getProfile with userId', async () => {
      mockAuthService.getProfile.mockResolvedValue({ data: { email: 'j@e.com' } });

      await controller.profile('user-id');

      expect(mockAuthService.getProfile).toHaveBeenCalledWith('user-id');
    });
  });

  describe('changePassword', () => {
    it('should call authService.changePassword', async () => {
      const dto = { currentPassword: 'old', newPassword: 'new' };
      mockAuthService.changePassword.mockResolvedValue({ message: 'Password changed successfully' });

      const result = await controller.changePassword('user-id', dto as any);

      expect(mockAuthService.changePassword).toHaveBeenCalledWith('user-id', dto);
      expect(result.message).toBe('Password changed successfully');
    });
  });

  describe('forgotPassword', () => {
    it('should call authService.forgotPassword', async () => {
      const dto = { email: 'j@e.com' };
      mockAuthService.forgotPassword.mockResolvedValue({ message: 'If that email exists, a reset link has been sent.' });

      await controller.forgotPassword(dto as any);

      expect(mockAuthService.forgotPassword).toHaveBeenCalledWith(dto);
    });
  });

  describe('resetPassword', () => {
    it('should call authService.resetPassword', async () => {
      const dto = { token: 'tok', newPassword: 'new' };
      mockAuthService.resetPassword.mockResolvedValue({ message: 'Password reset successfully. Please log in with your new password.' });

      await controller.resetPassword(dto as any);

      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(dto);
    });
  });
});
