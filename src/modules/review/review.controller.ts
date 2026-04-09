import { Request, Response } from 'express';
import { reviewService } from './review.service';

export async function create(req: Request, res: Response): Promise<void> {
  const data = await reviewService.create(req.user.sub, req.body);
  res.status(201).json(data);
}

export async function findByProduct(req: Request, res: Response): Promise<void> {
  const { lastId, take } = req.query as Record<string, string>;
  const data = await reviewService.findByProduct(
    parseInt(req.params.id, 10),
    lastId ? parseInt(lastId, 10) : undefined,
    take ? parseInt(take, 10) : 10,
  );
  res.json(data);
}

export async function findMyReviews(req: Request, res: Response): Promise<void> {
  const { lastId, take } = req.query as Record<string, string>;
  const data = await reviewService.findMyReviews(
    req.user.sub,
    lastId ? parseInt(lastId, 10) : undefined,
    take ? parseInt(take, 10) : 10,
  );
  res.json(data);
}

export async function update(req: Request, res: Response): Promise<void> {
  const data = await reviewService.update(req.user.sub, parseInt(req.params.id, 10), req.body);
  res.json(data);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const data = await reviewService.remove(req.user.sub, req.user.role, parseInt(req.params.id, 10));
  res.json(data);
}
