// Central, validated configuration. All secrets come from environment variables.
import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
}
if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24)) {
  throw new Error('JWT_SECRET must be set (>= 24 chars) in production.');
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Comma separated list. Supports a leading wildcard, e.g. https://*.vercel.app
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  // Required to self-register an admin account. Leave empty to disable admin sign-up.
  adminSignupCode: process.env.ADMIN_SIGNUP_CODE || '',
  // Timezone used for "today" in habits and daily analytics.
  appTz: process.env.APP_TZ || 'Asia/Kolkata',
};
