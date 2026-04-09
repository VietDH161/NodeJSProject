import { AppError } from './AppError';

export class ProductNotFoundException extends AppError {
  constructor(id?: number) { super(404, id ? `Không tìm thấy sản phẩm với ID: ${id}` : 'Không tìm thấy sản phẩm'); }
}

export class ProductOutOfStockException extends AppError {
  constructor(name: string) { super(400, `Sản phẩm "${name}" đã hết hàng`); }
}

export class ProductNotEnoughStockException extends AppError {
  constructor(name: string, available: number) { super(400, `Sản phẩm "${name}" không đủ số lượng (còn ${available})`); }
}

export class ProductImageNotFoundException extends AppError {
  constructor() { super(404, 'Không tìm thấy ảnh sản phẩm'); }
}
