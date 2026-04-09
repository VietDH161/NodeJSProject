import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { authenticate } from '../../common/guards/authenticate';
import { validateBody } from '../../common/utils/validate';
import { authService } from './auth.service';
import { AppError } from '../../common/errors/AppError';
import * as ctrl from './auth.controller';
import { RegisterDto, LoginDto } from './dto/register.dto';
import { SendOtpDto, VerifyOtpDto } from './dto/otp.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/resetPassword.dto';
import { SwitchLoginMethodDto } from './dto/switchLoginMethod.dto';
import bcrypt from 'bcrypt';
import { User } from '../../database/models/User.model';

export const authRouter = Router();

// Stricter rate limits for auth endpoints
const loginLimit   = rateLimit({ windowMs: 60_000, max: 5,  standardHeaders: true, legacyHeaders: false });
const otpSendLimit = rateLimit({ windowMs: 60_000, max: 3,  standardHeaders: true, legacyHeaders: false });
const otpVerLimit  = rateLimit({ windowMs: 60_000, max: 5,  standardHeaders: true, legacyHeaders: false });

async function localAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const { email, password } = req.body as LoginDto;
  if (!email || !password) return next(new AppError(400, 'Email và mật khẩu là bắt buộc'));

  const user = await User.findOne({ where: { email } }).catch(() => null);
  if (!user || !user.password) return next(new AppError(401, 'Email hoặc mật khẩu không đúng'));

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return next(new AppError(401, 'Email hoặc mật khẩu không đúng'));

  // Attach user to request (replaces req.user set by Passport)
  (req as any).user = user;
  next();
}

authRouter.post('/register',        loginLimit,    validateBody(RegisterDto),           asyncHandler(ctrl.register));
authRouter.post('/login',           loginLimit,    validateBody(LoginDto), asyncHandler(localAuth), asyncHandler(ctrl.login));
authRouter.post('/refresh',                                                              asyncHandler(ctrl.refresh));
authRouter.post('/logout',          authenticate,                                        asyncHandler(ctrl.logout));
authRouter.post('/send-otp',        otpSendLimit,  validateBody(SendOtpDto),            asyncHandler(ctrl.sendOtp));
authRouter.post('/verify-otp',      otpVerLimit,   validateBody(VerifyOtpDto),          asyncHandler(ctrl.verifyOtp));
authRouter.post('/forgot-password', otpSendLimit,  validateBody(ForgotPasswordDto),     asyncHandler(ctrl.forgotPassword));
authRouter.post('/reset-password',  otpVerLimit,   validateBody(ResetPasswordDto),      asyncHandler(ctrl.resetPassword));
authRouter.patch('/switch-method',  authenticate,  validateBody(SwitchLoginMethodDto),  asyncHandler(ctrl.switchLoginMethod));
