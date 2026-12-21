import type { Request, Response } from 'express';
import { REFRESH_COOKIE_NAME } from '../constants';
import { authService, type AuthResult } from '../services/auth.service';
import { clearRefreshCookie, setRefreshCookie } from '../services/token.service';
import { sendCreated, sendSuccess } from '../utils/apiResponse';

/** Refresh token goes into an httpOnly cookie; the access token is returned in the body. */
const respondWithSession = (res: Response, result: AuthResult, message: string, status = 200) => {
  setRefreshCookie(res, result.refreshToken);
  const data = { user: result.user, token: result.accessToken };
  return status === 201 ? sendCreated(res, data, message) : sendSuccess(res, data, message);
};

export const authController = {
  async register(req: Request, res: Response) {
    const { firstName, lastName, email, password } = req.body;
    const result = await authService.register({ firstName, lastName, email, password });
    respondWithSession(res, result, 'Account created successfully', 201);
  },

  async login(req: Request, res: Response) {
    const result = await authService.login(req.body.email, req.body.password);
    respondWithSession(res, result, 'Logged in successfully');
  },

  async refresh(req: Request, res: Response) {
    try {
      const result = await authService.refresh(req.cookies?.[REFRESH_COOKIE_NAME]);
      respondWithSession(res, result, 'Session refreshed');
    } catch (error) {
      clearRefreshCookie(res);
      throw error;
    }
  },

  async logout(req: Request, res: Response) {
    await authService.logout(req.cookies?.[REFRESH_COOKIE_NAME]);
    clearRefreshCookie(res);
    sendSuccess(res, null, 'Logged out');
  },

  async me(req: Request, res: Response) {
    sendSuccess(res, await authService.me(req.user!.id));
  },
};
