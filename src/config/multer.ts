import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Request } from 'express';
import { AppError } from '../common/errors/AppError';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

function fileFilter(_req: Request, file: Express.Multer.File, cb: FileFilterCallback) {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(400, 'Chỉ chấp nhận file ảnh định dạng JPG, JPEG, PNG, WebP'));
  }
}

function makeStorage(folder: string) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, path.join(process.cwd(), 'uploads', folder)),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    },
  });
}

export const productImageUpload = multer({
  storage: makeStorage('products'),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

export const avatarUpload = multer({
  storage: makeStorage('avatars'),
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});
