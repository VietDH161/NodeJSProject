import { Request, Response, NextFunction } from 'express';
import { logger } from '../../config/logger';

export function httpLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  res.on('finish', () => {
    const ms = Date.now() - start;
    const status = res.statusCode;

    const payload = {
      requestId: req.headers['x-request-id'] as string,
      method:    req.method,
      url:       req.originalUrl,
      status,
      ms,
      userId:    req.user?.sub ?? null,
      ip:        req.ip,
    };

    if (status >= 500) {
      logger.error('HTTP', payload);
    } else if (status >= 400) {
      logger.warn('HTTP', payload);
    } else {
      logger.info('HTTP', payload);
    }
  });

  next();
}
