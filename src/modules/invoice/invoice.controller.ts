import { Request, Response } from 'express';
import { invoiceService } from './invoice.service';

export async function create(req: Request, res: Response): Promise<void> {
  const data = await invoiceService.create(req.user.sub, req.user.role, req.body);
  res.status(201).json(data);
}

export async function findAll(req: Request, res: Response): Promise<void> {
  const { lastId, take } = req.query as Record<string, string>;
  const data = await invoiceService.findAll(
    req.user.sub, req.user.role,
    lastId ? parseInt(lastId, 10) : undefined,
    take ? parseInt(take, 10) : 10,
  );
  res.json(data);
}

export async function findByOrder(req: Request, res: Response): Promise<void> {
  const data = await invoiceService.findByOrder(parseInt(req.params.orderId, 10), req.user.sub, req.user.role);
  res.json(data);
}

export async function findOne(req: Request, res: Response): Promise<void> {
  const data = await invoiceService.findOne(parseInt(req.params.id, 10), req.user.sub, req.user.role);
  res.json(data);
}
