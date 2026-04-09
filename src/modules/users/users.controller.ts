import { Request, Response } from 'express';
import { usersService } from './users.service';

export async function getMe(req: Request, res: Response): Promise<void> {
  const data = await usersService.findById(req.user.sub);
  res.json(data);
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const data = await usersService.updateProfile(req.user.sub, req.body);
  res.json(data);
}

export async function updateAvatar(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, statusCode: 400, message: 'Vui lòng chọn file ảnh', timestamp: new Date().toISOString(), path: req.url });
    return;
  }
  const data = await usersService.updateAvatar(req.user.sub, req.file);
  res.json(data);
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const data = await usersService.changePassword(req.user.sub, req.body);
  res.json(data);
}

export async function deleteMe(req: Request, res: Response): Promise<void> {
  const data = await usersService.softDelete(req.user.sub);
  res.json(data);
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const data = await usersService.createUser(req.body);
  res.status(201).json(data);
}

export async function findAll(req: Request, res: Response): Promise<void> {
  const data = await usersService.findAll(req.query as any);
  res.json(data);
}

export async function findOne(req: Request, res: Response): Promise<void> {
  const data = await usersService.findById(parseInt(req.params.id, 10));
  res.json(data);
}

export async function updateRole(req: Request, res: Response): Promise<void> {
  const data = await usersService.updateRole(parseInt(req.params.id, 10), req.body);
  res.json(data);
}

export async function softDelete(req: Request, res: Response): Promise<void> {
  const data = await usersService.softDelete(parseInt(req.params.id, 10));
  res.json(data);
}

export async function restoreUser(req: Request, res: Response): Promise<void> {
  const data = await usersService.restoreUser(parseInt(req.params.id, 10));
  res.json(data);
}
