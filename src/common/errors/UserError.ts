import { AppError } from './AppError';

export class UserNotFoundException extends AppError {
  constructor(id?: number) { super(404, id ? `Không tìm thấy người dùng với ID: ${id}` : 'Không tìm thấy người dùng'); }
}

export class LastAdminException extends AppError {
  constructor() { super(400, 'Không thể thực hiện thao tác này vì đây là admin cuối cùng'); }
}
