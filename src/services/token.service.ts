import jwt, { type SignOptions } from 'jsonwebtoken';
import type { CookieOptions, Response } from 'express';
import { env } from '../config/env';
import { REFRESH_COOKIE_NAME } from '../constants';
import type { AccessTokenPayload, RefreshTokenPayload } from '../types';
import type { IUser } from '../models';
import { ApiError } from '../utils/ApiError';

type TokenUser = Pick<IUser, 'role' | 'tokenVersion'> & { _id: { toString(): string } };

/**
 * Short-lived access token (sent as `Authorization: Bearer`) +
 * long-lived refresh token (httpOnly cookie, revocable through `tokenVersion`).
 */
export const tokenService = {
  signAccessToken(user: TokenUser): string {
    const payload: AccessTokenPayload = { sub: user._id.toString(), role: user.role };
    return jwt.sign(payload, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpiresIn as SignOptions['expiresIn'] });
  },

  signRefreshToken(user: TokenUser): string {
    const payload: RefreshTokenPayload = { sub: user._id.toString(), tokenVersion: user.tokenVersion ?? 0 };
    return jwt.sign(payload, env.jwt.refreshSecret, {
      expiresIn: env.jwt.refreshExpiresIn as SignOptions['expiresIn'],
    });
  },

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      return jwt.verify(token, env.jwt.accessSecret) as unknown as AccessTokenPayload;
    } catch (error) {
      throw ApiError.unauthorized(
        error instanceof jwt.TokenExpiredError
          ? 'Session expired, please log in again'
          : 'Invalid token, please log in again',
      );
    }
  },

  verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      return jwt.verify(token, env.jwt.refreshSecret) as unknown as RefreshTokenPayload;
    } catch {
      throw ApiError.unauthorized('Session expired, please log in again');
    }
  },
};

const refreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProduction || env.cookieSameSite === 'none',
  sameSite: env.cookieSameSite,
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export const setRefreshCookie = (res: Response, token: string) =>
  res.cookie(REFRESH_COOKIE_NAME, token, refreshCookieOptions());

export const clearRefreshCookie = (res: Response) => {
  const { maxAge: _maxAge, ...options } = refreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, options);
};
