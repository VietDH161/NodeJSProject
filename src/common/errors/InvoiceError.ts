import { AppError } from './AppError';

export class InvoiceNotFoundException extends AppError {
  constructor() { super(404, 'Không tìm thấy hóa đơn'); }
}

export class InvoiceAlreadyExistsException extends AppError {
  constructor() { super(409, 'Đơn hàng này đã có hóa đơn'); }
}

export class InvoiceOrderNotEligibleException extends AppError {
  constructor() { super(400, 'Chỉ có thể tạo hóa đơn cho đơn hàng đã thanh toán hoặc hoàn thành'); }
}

export class InvoiceAccessDeniedException extends AppError {
  constructor() { super(403, 'Bạn không có quyền xem hóa đơn này'); }
}
