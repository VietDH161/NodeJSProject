import { Request, Response } from 'express';
import { cartService } from './cart.service';

export async function getCart(req: Request, res: Response): Promise<void> {
  const data = await cartService.getCart(req.user.sub);
  res.json(data);
}

export async function addItem(req: Request, res: Response): Promise<void> {
  const data = await cartService.addItem(req.user.sub, req.body);
  res.json(data);
}

export async function updateItem(req: Request, res: Response): Promise<void> {
  const data = await cartService.updateItem(req.user.sub, parseInt(req.params.id, 10), req.body);
  res.json(data);
}

export async function removeItem(req: Request, res: Response): Promise<void> {
  const data = await cartService.removeItem(req.user.sub, parseInt(req.params.id, 10));
  res.json(data);
}

export async function clearCart(req: Request, res: Response): Promise<void> {
  const data = await cartService.clearCart(req.user.sub);
  res.json(data);
}

export async function checkout(req: Request, res: Response): Promise<void> {
  const data = await cartService.checkout(req.user.sub, req.body);
  res.status(201).json(data);
}
