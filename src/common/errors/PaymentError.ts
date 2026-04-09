import { AppError } from './AppError';

export class PaymentNotFoundException extends AppError {
  constructor() { super(404, 'Không tìm thấy thanh toán'); }
}

export class PaymentOrderNotFoundException extends AppError {
  constructor() { super(404, 'Không tìm thấy đơn hàng để thanh toán'); }
}

export class PaymentOrderNotPendingException extends AppError {
  constructor() { super(400, 'Đơn hàng không ở trạng thái chờ thanh toán'); }
}

export class PaymentAlreadyExistsException extends AppError {
  constructor() { super(409, 'Đơn hàng này đã có thanh toán'); }
}

export class PaymentAccessDeniedException extends AppError {
  constructor() { super(403, 'Bạn không có quyền xem thanh toán này'); }
}

export class PaymentInvalidSignatureException extends AppError {
  constructor() { super(400, 'Chữ ký không hợp lệ'); }
}
