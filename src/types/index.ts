import type { Role } from '../constants';

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

/** The authenticated user attached to the request by the `protect` middleware. */
export interface AuthUser {
  id: string;
  role: Role;
  email: string;
  firstName: string;
  lastName: string;
}

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface RefreshTokenPayload {
  sub: string;
  /** Incremented on logout / password change to revoke existing refresh tokens. */
  tokenVersion: number;
}
