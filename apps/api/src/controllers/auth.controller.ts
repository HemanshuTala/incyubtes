import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { setAuthCookie } from '../utils/jwt';
import { registerSchema } from '../validators/auth.validator';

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
};
