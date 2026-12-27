import { User, type UserDocument } from '../models';
import { ApiError } from '../utils/ApiError';
import { tokenService } from './token.service';

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthResult {
  user: UserDocument;
  accessToken: string;
  refreshToken: string;
}

const issueTokens = (user: UserDocument): AuthResult => ({
  user,
  accessToken: tokenService.signAccessToken(user),
  refreshToken: tokenService.signRefreshToken(user),
});

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.toLowerCase().trim();
    if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');
    const user = await User.create({ ...input, email, role: 'user' });
    return issueTokens(user);
  },

  async login(email: string, password: string): Promise<AuthResult> {
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password +tokenVersion');
    // Same message for unknown email and wrong password, to avoid account enumeration.
    if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Invalid email or password');
    if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
    return issueTokens(user);
  },

  /** Exchanges a valid refresh token for a new token pair (refresh-token rotation). */
  async refresh(refreshToken: string | undefined): Promise<AuthResult> {
    if (!refreshToken) throw ApiError.unauthorized('No session, please log in');
    const payload = tokenService.verifyRefreshToken(refreshToken);
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user || user.tokenVersion !== payload.tokenVersion)
      throw ApiError.unauthorized('Session expired, please log in again');
    if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');
    return issueTokens(user);
  },

  /** Revokes every refresh token of the user by bumping `tokenVersion`. */
  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) return;
    try {
      const payload = tokenService.verifyRefreshToken(refreshToken);
      await User.updateOne({ _id: payload.sub, tokenVersion: payload.tokenVersion }, { $inc: { tokenVersion: 1 } });
    } catch {
      /* already invalid — nothing to revoke */
    }
  },

  async me(userId: string): Promise<UserDocument> {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user;
  },
};
