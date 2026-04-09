import { AppError } from './AppError';

export class CategoryNotFoundException extends AppError {
  constructor(id?: number) { super(404, id ? `Không tìm thấy danh mục với ID: ${id}` : 'Không tìm thấy danh mục'); }
}

export class CategoryHasProductsException extends AppError {
  constructor() { super(400, 'Không thể xóa danh mục vì còn sản phẩm thuộc danh mục này'); }
}

export class CategoryHasChildrenException extends AppError {
  constructor() { super(400, 'Không thể xóa danh mục vì còn danh mục con'); }
}
