import { User as DbUser } from '@shared/schema';

declare global {
  namespace Express {
    interface User extends DbUser {}
    
    interface Request {
      isAuthenticated(): boolean;
      user?: User;
      session?: any;
    }
  }
}

export {};
