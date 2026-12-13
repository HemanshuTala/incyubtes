import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { authService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { clearAuthCookie, setAuthCookie } from '../utils/jwt';
import { loginSchema, registerSchema } from '../validators/auth.validator';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = registerSchema.parse(req.body);
      const result = await authService.register(input);
      setAuthCookie(res, result.token);
      sendSuccess(res, 201, 'Account registered successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = loginSchema.parse(req.body);
      const result = await authService.login(input);
      setAuthCookie(res, result.token);
      sendSuccess(res, 200, 'Logged in successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async logout(_req: Request, res: Response): Promise<void> {
    clearAuthCookie(res);
    sendSuccess(res, 200, 'Logged out successfully', null);
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }
      const user = await authService.getCurrentUser(req.user.id);
      sendSuccess(res, 200, 'Authenticated user fetched successfully', { user });
    } catch (error) {
      next(error);
    }
  },

  async session(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendSuccess(res, 200, 'No active session', { user: null });
        return;
      }
      const user = await authService.getCurrentUser(req.user.id);
      sendSuccess(res, 200, 'Session active', { user });
    } catch (error) {
      next(error);
    }
  },
};
