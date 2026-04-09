import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { logger } from '../../config/logger';

export function globalErrorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): 

void {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    err instanceof Error
      ? err.message
      : 'Lỗi hệ thống máy chủ nội bộ';

  const logPayload = {
    requestId: req.headers['x-request-id'] as string,
    method:    req.method,
    url:       req.url,
    userId:    req.user?.sub ?? null,
    statusCode,
    message,
  };

  if (statusCode >= 500) {
    logger.error('Unhandled error', {
      ...logPayload,
      stack: err instanceof Error ? err.stack : undefined,
    });
  } else {
    logger.warn('Client error', logPayload);
  }

  // Use the original json to bypass responseTransform
  res.status(statusCode);
    (Response.prototype.json as any).call(res, {
    success: false,
    statusCode,
    timestamp: new Date().toISOString(),
    path: req.url,
    message,
  });
}
