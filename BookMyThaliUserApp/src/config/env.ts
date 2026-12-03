// Centralized API environment configuration.
// Keep Local and Production environments cleanly separated.
// Change APP_ENV to 'local' only when testing against a local Flask server.

export type AppEnvironment = 'production' | 'local';

export const APP_ENV: AppEnvironment = 'production';

export const LOCAL_API_URL = 'http://10.0.2.2:5000';
export const DEV_API_URL = LOCAL_API_URL;
export const PRODUCTION_API_URL = 'https://makemythali-backend.onrender.com';

export function getDefaultApiUrl(): string {
  return APP_ENV === 'production' ? PRODUCTION_API_URL : LOCAL_API_URL;
}

export function isLocalOrLanUrl(url?: string | null): boolean {
  if (!url) return false;
  return /:\/\/(10\.0\.2\.2|127\.0\.0\.1|localhost|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:|\/|$)/i.test(
    url,
  );
}

export const isLocalhostUrl = isLocalOrLanUrl;
