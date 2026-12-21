import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
};

const optional = (key: string, fallback: string): string => process.env[key] || fallback;

const nodeEnv = optional('NODE_ENV', 'development');

/** Typed, validated configuration. Import this instead of reading process.env directly. */
export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(optional('PORT', '3000')),
  clientUrls: optional('CLIENT_URL', 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean),

  mongoUri: required('MONGO_URI'),

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    accessExpiresIn: optional('JWT_ACCESS_EXPIRES_IN', '15m'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    refreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '7d'),
  },
  bcryptSaltRounds: Number(optional('BCRYPT_SALT_ROUNDS', '12')),
  cookieSameSite: optional('COOKIE_SAME_SITE', 'lax') as 'lax' | 'strict' | 'none',

  rateLimit: {
    windowMs: Number(optional('RATE_LIMIT_WINDOW_MINUTES', '15')) * 60 * 1000,
    max: Number(optional('RATE_LIMIT_MAX', '1000')),
    authMax: Number(optional('AUTH_RATE_LIMIT_MAX', '20')),
  },
} as const;

if (env.isProduction && (env.jwt.accessSecret.length < 32 || env.jwt.refreshSecret.length < 32)) {
  throw new Error('JWT secrets must be at least 32 characters long in production');
}
