import { Request, Response } from 'express';
import { paymentService } from './payment.service';

export async function createPayment(req: Request, res: Response): Promise<void> {
  const ipAddr =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ??
    req.socket?.remoteAddress ??
    '127.0.0.1';
  const data = await paymentService.createPayment(req.user.sub, req.body, ipAddr);
  res.status(201).json(data);
}

// VNPay IPN — must bypass response transform, return raw JSON
export async function vnpayIpn(req: Request, res: Response): Promise<void> {
  const result = await paymentService.handleVnpayIpn(req.query as Record<string, string>);
  // Bypass transform interceptor — write directly
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (Response.prototype.json as any).call(res.status(200), result);
}

export async function vnpayReturn(req: Request, res: Response): Promise<void> {
  const data = await paymentService.handleVnpayReturn(req.query as Record<string, string>);
  res.json(data);
}

export async function findAll(req: Request, res: Response): Promise<void> {
  const { lastId, take } = req.query as Record<string, string>;
  const data = await paymentService.findAll(
    req.user.sub,
    req.user.role,
    lastId ? parseInt(lastId, 10) : undefined,
    take ? parseInt(take, 10) : 10,
  );
  res.json(data);
}

export async function findOne(req: Request, res: Response): Promise<void> {
  const data = await paymentService.findOne(parseInt(req.params.id, 10), req.user.sub, req.user.role);
  res.json(data);
}
