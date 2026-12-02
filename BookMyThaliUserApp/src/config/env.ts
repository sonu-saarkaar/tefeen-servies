// Centralized API environment configuration.
// In development (__DEV__ = true), the app connects to the local backend.
// In production (__DEV__ = false), the app automatically uses PRODUCTION_API_URL.

export const DEV_API_URL = 'http://10.0.2.2:5000';
export const PRODUCTION_API_URL = 'https://api.makemythali.com';

export function getDefaultApiUrl(): string {
  return __DEV__ ? DEV_API_URL : PRODUCTION_API_URL;
}

export function isLocalhostUrl(url?: string | null): boolean {
  if (!url) return false;
  return /:\/\/(10\.0\.2\.2|127\.0\.0\.1|localhost)(:|\/|$)/i.test(url);
}
