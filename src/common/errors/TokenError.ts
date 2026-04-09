import { AppError } from './AppError';

export class TokenExpiredException extends AppError {
  constructor() { super(401, 'Token đã hết hạn'); }
}

export class InvalidTokenSignatureException extends AppError {
  constructor() { super(401, 'Token không hợp lệ'); }
}

export class RefreshTokenExpiredException extends AppError {
  constructor() { super(403, 'Refresh token đã hết hạn. Vui lòng đăng nhập lại'); }
}

export class RefreshTokenReuseException extends AppError {
  constructor() { super(403, 'Phát hiện tái sử dụng refresh token. Vui lòng đăng nhập lại trên tất cả thiết bị'); }
}
