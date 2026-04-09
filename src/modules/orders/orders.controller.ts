import { Request, Response } from 'express';
import { ordersService } from './orders.service';
import { OrderStatus } from '../../enums';

export async function create(req: Request, res: Response): Promise<void> {
  const data = await ordersService.create(req.user.sub, req.body);
  res.status(201).json(data);
}

export async function findAll(req: Request, res: Response): Promise<void> {
  const { lastId, take, status } = req.query as Record<string, string>;
  const data = await ordersService.findAll(
    req.user.sub,
    req.user.role,
    lastId ? parseInt(lastId, 10) : undefined,
    take ? parseInt(take, 10) : 10,
    status as OrderStatus | undefined,
  );
  res.json(data);
}

export async function findOne(req: Request, res: Response): Promise<void> {
  const data = await ordersService.findOne(parseInt(req.params.id, 10), req.user.sub, req.user.role);
  res.json(data);
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const data = await ordersService.updateStatus(parseInt(req.params.id, 10), req.body);
  res.json(data);
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const data = await ordersService.cancel(parseInt(req.params.id, 10), req.user.sub);
  res.json(data);
}
