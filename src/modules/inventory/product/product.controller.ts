import { Request, Response } from 'express';
import { productService } from './product.service';
import { productImageService } from './productImage.service';

export async function create(req: Request, res: Response): Promise<void> {
  const product = await productService.create(req.body);
  const files = req.files as Express.Multer.File[] | undefined;
  if (files?.length) {
    await productImageService.uploadImages(product.id, files);
  }
  const data = await productService.findOne(product.id);
  res.status(201).json(data);
}

export async function findAll(req: Request, res: Response): Promise<void> {
  const data = await productService.findAll(req.query as any);
  res.json(data);
}

export async function findOne(req: Request, res: Response): Promise<void> {
  const data = await productService.findOne(parseInt(req.params.id, 10));
  res.json(data);
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseInt(req.params.id, 10);
  await productService.update(id, req.body);
  const files = req.files as Express.Multer.File[] | undefined;
  if (files?.length) {
    await productImageService.uploadImages(id, files);
  }
  const data = await productService.findOne(id);
  res.json(data);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const data = await productService.remove(parseInt(req.params.id, 10));
  res.json(data);
}

export async function uploadImages(req: Request, res: Response): Promise<void> {
  const files = req.files as Express.Multer.File[];
  if (!files?.length) {
    res.status(400).json({ success: false, statusCode: 400, message: 'Vui lòng chọn ít nhất 1 file ảnh', timestamp: new Date().toISOString(), path: req.url });
    return;
  }
  const mainIndex = req.body.mainIndex !== undefined ? parseInt(req.body.mainIndex, 10) : undefined;
  const data = await productImageService.uploadImages(parseInt(req.params.id, 10), files, mainIndex);
  res.json(data);
}

export async function getImages(req: Request, res: Response): Promise<void> {
  const data = await productImageService.getProductImages(parseInt(req.params.id, 10));
  res.json(data);
}

export async function setMainImage(req: Request, res: Response): Promise<void> {
  const data = await productImageService.setMainImage(
    parseInt(req.params.id, 10),
    parseInt(req.params.imageId, 10),
  );
  res.json(data);
}

export async function deleteImage(req: Request, res: Response): Promise<void> {
  const data = await productImageService.deleteImage(
    parseInt(req.params.id, 10),
    parseInt(req.params.imageId, 10),
  );
  res.json(data);
}
