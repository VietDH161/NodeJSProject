import { AppError } from './AppError';

export class EmailAlreadyExistsException extends AppError {
  constructor() { super(409, 'Email này đã được sử dụng'); }
}

export class AccountNotVerifiedException extends AppError {
  constructor() { super(403, 'Tài khoản chưa được xác thực email. Vui lòng xác thực trước khi đăng nhập'); }
}

export class EmailNotCorrectException extends AppError {
  constructor() { super(401, 'Email hoặc mật khẩu không đúng'); }
}

export class PasswordNotCorrectException extends AppError {
  constructor() { super(401, 'Mật khẩu không đúng'); }
}

export class AccountDeletedException extends AppError {
  constructor(id: number) { super(403, `Tài khoản #${id} đã bị vô hiệu hóa`); }
}

export class SocialAccountLinkException extends AppError {
  constructor(provider: string) { super(409, `Email đã liên kết với tài khoản ${provider}`); }
}

export class InvalidLoginMethodException extends AppError {
  constructor(method: string) { super(400, `Tài khoản này đăng nhập bằng ${method}`); }
}
