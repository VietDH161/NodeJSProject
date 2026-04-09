import { Request, Response } from 'express';
import { categoryService } from './category.service';

export async function create(req: Request, res: Response): Promise<void> {
  const data = await categoryService.create(req.body);
  res.status(201).json(data);
}

export async function findAll(_req: Request, res: Response): Promise<void> {
  const data = await categoryService.findAllTreeInfinite();
  res.json(data);
}

export async function findOne(req: Request, res: Response): Promise<void> {
  const data = await categoryService.findOne(parseInt(req.params.id, 10));
  res.json(data);
}

export async function update(req: Request, res: Response): Promise<void> {
  const data = await categoryService.update(parseInt(req.params.id, 10), req.body);
  res.json(data);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const data = await categoryService.remove(parseInt(req.params.id, 10));
  res.json(data);
}
