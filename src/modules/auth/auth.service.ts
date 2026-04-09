import { randomInt } from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { Op } from 'sequelize';

import { env } from '../../config/env';
import { User } from '../../database/models/User.model';
import { Profile } from '../../database/models/Profile.model';
import { VerificationToken } from '../../database/models/VerificationToken.model';
import { mailService } from '../mail/mail.service';
import { AppError } from '../../common/errors/AppError';
import { Role, LogOpt, VerifyType } from '../../enums';
import type { RegisterDto, LoginDto } from './dto/register.dto';
import type { VerifyOtpDto } from './dto/otp.dto';
import type { ResetPasswordDto } from './dto/resetPassword.dto';
import type { SwitchLoginMethodDto } from './dto/switchLoginMethod.dto';
import { sequelize } from '../../config/database';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export class AuthService {

  // ── Register ────────────────────────────────────────────────────────────────

  async register(dto: RegisterDto) {
    const existing = await User.findOne({ where: { email: dto.email } });
    if (existing) throw new AppError(409, 'Email đã được sử dụng');

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await sequelize.transaction(async (t) => {
      const newUser = await User.create(
        { email: dto.email, password: hashedPassword, role: Role.CUSTOMER },
        { transaction: t },
      );
      await Profile.create({ user_id: newUser.id, fullname: dto.fullName }, { transaction: t });
      return newUser;
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isVerify: user.isVerify,
      createdAt: user.createdAt,
    };
  }

  // ── Login ────────────────────────────────────────────────────────────────────

  async login(user: User) {
    if (user.deletedAt) throw new AppError(403, `Tài khoản #${user.id} đã bị vô hiệu hóa`);
    if (!user.isVerify) throw new AppError(403, 'Tài khoản chưa được xác thực email. Vui lòng xác thực trước khi đăng nhập');

    const tokens = this.signTokens(user.id, user.email, user.role);
    await this.updateRefreshToken(user.id, tokens.refreshToken);
    return tokens;
  }

  // ── Token Rotation ───────────────────────────────────────────────────────────

  async refreshTokens(refreshToken: string) {
    let payload: { sub: number; email: string; role: string };
    try {
      payload = jwt.verify(refreshToken, env.RT_SECRET) as unknown as typeof payload;
    } catch {
      throw new AppError(403, 'Refresh token không hợp lệ hoặc đã hết hạn');
    }

    const user = await User.findByPk(payload.sub);
    if (!user || user.deletedAt || !user.hashedRefreshToken) {
      throw new AppError(403, 'Truy cập bị từ chối');
    }

    const isMatched = await bcrypt.compare(refreshToken, user.hashedRefreshToken);
    if (!isMatched) {
      await user.update({ hashedRefreshToken: null });
      throw new AppError(403, 'Phát hiện tái sử dụng refresh token. Vui lòng đăng nhập lại trên tất cả thiết bị');
    }

    const tokens = this.signTokens(user.id, user.email, user.role);
    await this.updateRefreshToken(user.id, tokens.refreshToken);
    return tokens;
  }

  // ── Logout ───────────────────────────────────────────────────────────────────

  async logout(userId: number) {
    await User.update({ hashedRefreshToken: null }, { where: { id: userId } });
    return { message: 'Đăng xuất thành công' };
  }

  // ── OTP / Email Verification ─────────────────────────────────────────────────

  async sendOtp(email: string) {
    const user = await User.findOne({ where: { email } });
    if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');
    if (user.isVerify) throw new AppError(409, 'Tài khoản đã được xác thực');

    // Delete old OTPs first
    await VerificationToken.destroy({ where: { userId: user.id, type: VerifyType.EMAIL_OTP } });

    const code = this.generateCode();
    await VerificationToken.create({
      userId: user.id,
      code,
      type: VerifyType.EMAIL_OTP,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    mailService.sendOtp(email, code).catch((err) => console.error('[Mail] sendOtp error:', err));
    return { message: 'Đã gửi mã OTP về email' };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const user = await User.findOne({ where: { email: dto.email } });
    if (!user) throw new AppError(404, 'Không tìm thấy tài khoản');

    const token = await VerificationToken.findOne({
      where: { userId: user.id, code: dto.code, type: VerifyType.EMAIL_OTP },
    });

    if (!token) throw new AppError(400, 'Mã OTP không hợp lệ');
    if (token.expiresAt < new Date()) throw new AppError(400, 'Mã OTP đã hết hạn');

    await sequelize.transaction(async (t) => {
      await user.update({ isVerify: true }, { transaction: t });
      await token.destroy({ transaction: t });
    });

    return { message: 'Xác thực tài khoản thành công' };
  }

  // ── Forgot / Reset Password ──────────────────────────────────────────────────

  async forgotPassword(email: string) {
    const user = await User.findOne({ where: { email } });

    if (!user || user.deletedAt) {
      return { message: 'Nếu email tồn tại, mã xác nhận sẽ được gửi về' };
    }

    await VerificationToken.destroy({ where: { userId: user.id, type: VerifyType.RESET_PASSWORD } });

    const code = this.generateCode();
    await VerificationToken.create({
      userId: user.id,
      code,
      type: VerifyType.RESET_PASSWORD,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    mailService.sendResetPassword(email, code).catch((err) => console.error('[Mail] sendResetPassword error:', err));
    return { message: 'Nếu email tồn tại, mã xác nhận sẽ được gửi về' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await User.findOne({ where: { email: dto.email } });
    if (!user) throw new AppError(400, 'Mã xác nhận không hợp lệ hoặc đã hết hạn');

    const token = await VerificationToken.findOne({
      where: { userId: user.id, code: dto.code, type: VerifyType.RESET_PASSWORD },
    });

    if (!token || token.expiresAt < new Date()) {
      throw new AppError(400, 'Mã xác nhận không hợp lệ hoặc đã hết hạn');
    }

    const hashed = await bcrypt.hash(dto.newPassword, 10);

    await sequelize.transaction(async (t) => {
      await user.update({ password: hashed, hashedRefreshToken: null }, { transaction: t });
      await token.destroy({ transaction: t });
    });

    return { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  // ── Switch Login Method ──────────────────────────────────────────────────────

  async switchLoginMethod(userId: number, dto: SwitchLoginMethodDto) {
    const user = await User.findOne({ where: { id: userId } });
    if (!user || user.deletedAt) throw new AppError(400, 'Không tìm thấy tài khoản');

    if (user.logOpt === dto.newMethod) {
      throw new AppError(400, `Tài khoản đã đang dùng phương thức ${dto.newMethod}`);
    }

    if (dto.newMethod === LogOpt.EMAIL) {
      const hashed = await bcrypt.hash(dto.newPassword!, 10);
      await user.update({ logOpt: LogOpt.EMAIL, logOptID: null, password: hashed, hashedRefreshToken: null });
    } else {
      const googleSub = await this.verifyGoogleToken(dto.idToken!);
      await user.update({ logOpt: dto.newMethod, logOptID: googleSub, password: null, hashedRefreshToken: null });
    }

    return { message: `Đã chuyển sang đăng nhập bằng ${dto.newMethod}. Vui lòng đăng nhập lại.` };
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  signTokens(userId: number, email: string, role: string) {
    const payload = { sub: userId, email, role };
    return {
      accessToken: jwt.sign(payload, env.AT_SECRET, { expiresIn: '15m' }),
      refreshToken: jwt.sign(payload, env.RT_SECRET, { expiresIn: '7d' }),
    };
  }

  async updateRefreshToken(userId: number, rt: string) {
    const hashed = await bcrypt.hash(rt, 10);
    await User.update({ hashedRefreshToken: hashed }, { where: { id: userId } });
  }

  private async verifyGoogleToken(idToken: string): Promise<string> {
    try {
      const ticket = await googleClient.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
      const payload = ticket.getPayload();
      if (!payload?.sub) throw new Error('Invalid payload');
      return payload.sub;
    } catch {
      throw new AppError(400, 'Google token không hợp lệ hoặc đã hết hạn');
    }
  }

  private generateCode(): string {
    return randomInt(100000, 1000000).toString();
  }
}

export const authService = new AuthService();
