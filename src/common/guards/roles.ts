import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { Role } from '../../enums';

export function requireRoles(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, 'Chưa xác thực'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Bạn không có quyền thực hiện thao tác này'));
    }
    next();
  };
}
