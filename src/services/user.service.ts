import type { Role } from '../constants';
import { Cart, User, Wishlist, type UserDocument } from '../models';
import { ApiError } from '../utils/ApiError';
import { buildPagination, getPageParams } from '../utils/pagination';
import { escapeRegex } from '../utils/strings';

export interface ProfileUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface AdminUserUpdate {
  role?: Role;
  isActive?: boolean;
}

export interface UserListQuery {
  search?: string;
  role?: Role;
  page?: unknown;
  limit?: unknown;
}

const findUserOrThrow = async (id: string): Promise<UserDocument> => {
  const user = await User.findById(id);
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

export const userService = {
  getProfile: findUserOrThrow,

  async updateProfile(userId: string, changes: ProfileUpdate) {
    const user = await findUserOrThrow(userId);
    if (changes.firstName !== undefined) user.firstName = changes.firstName;
    if (changes.lastName !== undefined) user.lastName = changes.lastName;
    if (changes.phone !== undefined) user.phone = changes.phone || undefined;
    return user.save();
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await User.findById(userId).select('+password +tokenVersion');
    if (!user) throw ApiError.notFound('User not found');
    if (!(await user.comparePassword(currentPassword))) {
      throw ApiError.badRequest('Current password is incorrect', { currentPassword: 'Current password is incorrect' });
    }
    user.password = newPassword;
    user.tokenVersion += 1; // sign out other sessions
    return user.save();
  },

  // ---------- admin ----------
  async list(query: UserListQuery) {
    const filter: Record<string, unknown> = {};
    if (query.role) filter.role = query.role;
    if (query.search?.trim()) {
      const re = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ firstName: re }, { lastName: re }, { email: re }];
    }
    const page = getPageParams(query, 20);
    const [items, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
      User.countDocuments(filter),
    ]);
    return { items, pagination: buildPagination(total, page) };
  },

  async updateByAdmin(adminId: string, userId: string, changes: AdminUserUpdate) {
    if (adminId === userId) throw ApiError.badRequest('You cannot change your own account here');
    const user = await User.findById(userId).select('+tokenVersion');
    if (!user) throw ApiError.notFound('User not found');
    if (changes.role !== undefined) user.role = changes.role;
    if (changes.isActive !== undefined) {
      if (user.isActive && !changes.isActive) user.tokenVersion += 1; // end their sessions
      user.isActive = changes.isActive;
    }
    return user.save();
  },

  async remove(adminId: string, userId: string) {
    if (adminId === userId) throw ApiError.badRequest('You cannot delete your own account');
    const user = await User.findByIdAndDelete(userId);
    if (!user) throw ApiError.notFound('User not found');
    // Orders keep a snapshot of the customer, so only personal collections are removed.
    await Promise.all([Cart.deleteOne({ user: user._id }), Wishlist.deleteOne({ user: user._id })]);
    return { _id: user._id.toString() };
  },
};
