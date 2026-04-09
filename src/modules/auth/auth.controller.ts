import { Request, Response } from 'express';
import { authService } from './auth.service';
import { User } from '../../database/models/User.model';

export async function register(req: Request, res: Response): Promise<void> {
  const data = await authService.register(req.body);
  res.status(201).json(data);
}

export async function login(req: Request, res: Response): Promise<void> {
  const data = await authService.login(req.user as unknown as User);
  res.locals.message = 'Đăng nhập thành công';
  res.json(data);
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const rt = (req.headers['x-refresh-token'] as string) ?? req.body?.refreshToken;
  if (!rt) {
    res.status(401).json({ success: false, statusCode: 401, message: 'Thiếu refresh token' });
    return;
  }
  const data = await authService.refreshTokens(rt);
  res.json(data);
}

export async function logout(req: Request, res: Response): Promise<void> {
  const data = await authService.logout(req.user.sub);
  res.json(data);
}

export async function sendOtp(req: Request, res: Response): Promise<void> {
  const data = await authService.sendOtp(req.body.email);
  res.json(data);
}

export async function verifyOtp(req: Request, res: Response): Promise<void> {
  const data = await authService.verifyOtp(req.body);
  res.json(data);
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const data = await authService.forgotPassword(req.body.email);
  res.json(data);
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const data = await authService.resetPassword(req.body);
  res.json(data);
}

export async function switchLoginMethod(req: Request, res: Response): Promise<void> {
  const data = await authService.switchLoginMethod(req.user.sub, req.body);
  res.json(data);
}
