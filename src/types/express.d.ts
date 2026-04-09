import { Role } from '../enums';

declare global {
  namespace Express {
    interface Request {
      user: {
        sub: number;
        email: string;
        role: Role;
      };
    }
  }
}
