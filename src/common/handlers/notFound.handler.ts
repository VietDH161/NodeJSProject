import { Request, Response } from 'express';

export function notFoundHandler(req: Request, res: Response): void {
  (Response.prototype.json as any).call(res.status(404), {
    success: false,
    statusCode: 404,
    timestamp: new Date().toISOString(),
    path: req.url,
    message: `Không tìm thấy route: ${req.method} ${req.url}`,
  });
}
