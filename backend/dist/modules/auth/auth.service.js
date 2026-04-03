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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const user_schema_1 = require("./schemas/user.schema");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
let AuthService = class AuthService {
    constructor(userModel, jwtService, configService) {
        this.userModel = userModel;
        this.jwtService = jwtService;
        this.configService = configService;
    }
    async register(dto) {
        const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() });
        if (existing)
            throw new common_1.ConflictException('Email already registered');
        const hashedPassword = await bcrypt.hash(dto.password, 12);
        const user = await this.userModel.create({
            ...dto,
            email: dto.email.toLowerCase(),
            password: hashedPassword,
            role: roles_decorator_1.Role.EMPLOYEE,
        });
        const tokens = await this.generateTokens(user);
        await this.updateRefreshToken(user._id.toString(), tokens.refreshToken);
        return {
            message: 'Registration successful',
            data: { user: this.sanitizeUser(user), ...tokens },
        };
    }
    async login(dto) {
        const user = await this.userModel
            .findOne({ email: dto.email.toLowerCase() })
            .select('+password');
        if (!user || !user.password)
            throw new common_1.UnauthorizedException('Invalid credentials');
        const passwordValid = await bcrypt.compare(dto.password, user.password);
        if (!passwordValid)
            throw new common_1.UnauthorizedException('Invalid credentials');
        if (!user.isActive)
            throw new common_1.UnauthorizedException('Account is deactivated');
        await this.userModel.findByIdAndUpdate(user._id, { lastLogin: new Date() });
        const tokens = await this.generateTokens(user);
        await this.updateRefreshToken(user._id.toString(), tokens.refreshToken);
        return {
            message: 'Login successful',
            data: { user: this.sanitizeUser(user), ...tokens },
        };
    }
    async validateUser(email, password) {
        const user = await this.userModel
            .findOne({ email: email.toLowerCase() })
            .select('+password');
        if (!user)
            return null;
        const valid = await bcrypt.compare(password, user.password);
        return valid ? user : null;
    }
    async validateGoogleUser(googleUser) {
        let user = await this.userModel.findOne({ email: googleUser.email.toLowerCase() });
        if (!user) {
            user = await this.userModel.create({
                email: googleUser.email.toLowerCase(),
                firstName: googleUser.firstName,
                lastName: googleUser.lastName,
                avatar: googleUser.avatar,
                googleId: googleUser.googleId,
                isEmailVerified: true,
                role: roles_decorator_1.Role.EMPLOYEE,
            });
        }
        else if (!user.googleId) {
            user = await this.userModel.findByIdAndUpdate(user._id, { googleId: googleUser.googleId, avatar: googleUser.avatar }, { new: true });
        }
        const tokens = await this.generateTokens(user);
        await this.updateRefreshToken(user._id.toString(), tokens.refreshToken);
        return { user: this.sanitizeUser(user), ...tokens };
    }
    async refreshTokens(dto) {
        try {
            const payload = this.jwtService.verify(dto.refreshToken, {
                secret: this.configService.get('jwt.refreshSecret'),
            });
            const user = await this.userModel.findById(payload.sub).select('+refreshToken');
            if (!user || !user.refreshToken)
                throw new common_1.UnauthorizedException('Invalid refresh token');
            const tokenMatch = await bcrypt.compare(dto.refreshToken, user.refreshToken);
            if (!tokenMatch)
                throw new common_1.UnauthorizedException('Invalid refresh token');
            const tokens = await this.generateTokens(user);
            await this.updateRefreshToken(user._id.toString(), tokens.refreshToken);
            return { message: 'Tokens refreshed', data: tokens };
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid or expired refresh token');
        }
    }
    async logout(userId) {
        await this.userModel.findByIdAndUpdate(userId, { refreshToken: null });
        return { message: 'Logged out successfully' };
    }
    async changePassword(userId, dto) {
        const user = await this.userModel.findById(userId).select('+password');
        if (!user)
            throw new common_1.BadRequestException('User not found');
        const valid = await bcrypt.compare(dto.currentPassword, user.password);
        if (!valid)
            throw new common_1.BadRequestException('Current password is incorrect');
        const hashed = await bcrypt.hash(dto.newPassword, 12);
        await this.userModel.findByIdAndUpdate(userId, { password: hashed, refreshToken: null });
        return { message: 'Password changed successfully' };
    }
    async getProfile(userId) {
        const user = await this.userModel
            .findById(userId)
            .populate('employeeId', 'employeeId department designation');
        if (!user)
            throw new common_1.BadRequestException('User not found');
        return { message: 'Profile fetched', data: user };
    }
    async generateTokens(user) {
        const payload = { sub: user._id.toString(), email: user.email, role: user.role };
        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload, {
                secret: this.configService.get('jwt.accessSecret'),
                expiresIn: this.configService.get('jwt.accessExpiry', '15m'),
            }),
            this.jwtService.signAsync(payload, {
                secret: this.configService.get('jwt.refreshSecret'),
                expiresIn: this.configService.get('jwt.refreshExpiry', '7d'),
            }),
        ]);
        return { accessToken, refreshToken };
    }
    async updateRefreshToken(userId, refreshToken) {
        const hashed = await bcrypt.hash(refreshToken, 10);
        await this.userModel.findByIdAndUpdate(userId, { refreshToken: hashed });
    }
    sanitizeUser(user) {
        const { password, refreshToken, ...sanitized } = user.toObject();
        return sanitized;
    }
    async forgotPassword(dto) {
        const user = await this.userModel.findOne({ email: dto.email.toLowerCase() });
        if (!user)
            return { message: 'If that email exists, a reset link has been sent.' };
        const token = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + 60 * 60 * 1000);
        await this.userModel.findByIdAndUpdate(user._id, {
            passwordResetToken: token,
            passwordResetExpires: expires,
        });
        const frontendUrl = this.configService.get('FRONTEND_URL', 'http://localhost:3000');
        const resetUrl = `${frontendUrl}/reset-password?token=${token}`;
        await this.sendResetEmail(user.email, user.firstName, resetUrl);
        return { message: 'If that email exists, a reset link has been sent.' };
    }
    async resetPassword(dto) {
        const user = await this.userModel.findOne({
            passwordResetToken: dto.token,
            passwordResetExpires: { $gt: new Date() },
        });
        if (!user)
            throw new common_1.BadRequestException('Reset token is invalid or has expired');
        const hashed = await bcrypt.hash(dto.newPassword, 12);
        await this.userModel.findByIdAndUpdate(user._id, {
            password: hashed,
            passwordResetToken: null,
            passwordResetExpires: null,
            refreshToken: null,
        });
        return { message: 'Password reset successfully. Please log in with your new password.' };
    }
    async sendResetEmail(to, firstName, resetUrl) {
        const transporter = nodemailer.createTransport({
            host: this.configService.get('SMTP_HOST', 'smtp.gmail.com'),
            port: this.configService.get('SMTP_PORT', 587),
            secure: false,
            auth: {
                user: this.configService.get('SMTP_USER'),
                pass: this.configService.get('SMTP_PASS'),
            },
        });
        await transporter.sendMail({
            from: this.configService.get('SMTP_FROM', 'EMS System <noreply@ems.com>'),
            to,
            subject: 'Reset your EMS password',
            html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto">
          <h2>Hi ${firstName},</h2>
          <p>You requested a password reset for your EMS account.</p>
          <p>Click the button below to reset your password. This link expires in <strong>1 hour</strong>.</p>
          <a href="${resetUrl}" style="display:inline-block;margin:20px 0;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
            Reset Password
          </a>
          <p style="color:#666;font-size:13px">If you didn't request this, you can safely ignore this email.</p>
          <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
          <p style="color:#999;font-size:12px">Employee Management System</p>
        </div>
      `,
        });
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map