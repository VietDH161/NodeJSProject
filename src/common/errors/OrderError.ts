import { AppError } from './AppError';

export class OrderNotFoundException extends AppError {
  constructor(id?: number) { super(404, id ? `Không tìm thấy đơn hàng với ID: ${id}` : 'Không tìm thấy đơn hàng'); }
}

export class OrderCannotCancelException extends AppError {
  constructor() { super(400, 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái PENDING'); }
}

export class OrderInvalidStatusException extends AppError {
  constructor(from: string, to: string) { super(400, `Không thể chuyển trạng thái từ "${from}" sang "${to}"`); }
}

export class OrderAccessDeniedException extends AppError {
  constructor() { super(403, 'Bạn không có quyền xem đơn hàng này'); }
}
