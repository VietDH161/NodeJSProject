import { Request, Response, NextFunction } from 'express';

export function responseTransform(_req: Request, res: Response, next: NextFunction): void {
  const originalJson = res.json.bind(res);

  res.json = function (body: unknown) {
    if (body && typeof body === 'object' && (body as Record<string, unknown>).success === false) {
      return originalJson(body);
    }

    return originalJson({
      statusCode: res.statusCode,
      message: res.locals.message ?? 'Thao tác thành công',
      data: body ?? null,
    });
  };

  next();
}
