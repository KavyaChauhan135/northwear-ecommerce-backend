import { mongoIdParam } from './common.validation';

export const wishlistProductRules = [mongoIdParam('productId')];
