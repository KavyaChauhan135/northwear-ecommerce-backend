import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../constants';
import { User } from '../models';
import { tokenService } from '../services/token.service';
import { ApiError } from '../utils/ApiError';

const extractToken = (req: Request): string | undefined => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return undefined;
};

/** Requires a valid access token and an active account. Attaches `req.user`. */
export const protect = async (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized();

  const payload = tokenService.verifyAccessToken(token);
  const user = await User.findById(payload.sub).select('firstName lastName email role isActive').lean();
  if (!user) throw ApiError.unauthorized('This account no longer exists');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');

  req.user = {
    id: user._id.toString(),
    role: user.role,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
  };
  next();
};

/** Role-based authorisation. Use after `protect`. */
const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden('Admin access required');
    next();
  };

export const adminOnly = [protect, authorize('admin')];
