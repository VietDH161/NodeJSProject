import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../errors/AppError';
import { Role } from '../../enums';

interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new AppError(401, 'Thiếu token xác thực'));
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.AT_SECRET) as unknown as JwtPayload;
    req.user = { sub: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch (err: unknown) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new AppError(401, 'Token đã hết hạn'));
    }
    return next(new AppError(401, 'Token không hợp lệ'));
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.AT_SECRET) as unknown as JwtPayload;
    req.user = { sub: payload.sub, email: payload.email, role: payload.role };
  } catch {
    // ignore invalid token for optional auth
  }
  next();
}
