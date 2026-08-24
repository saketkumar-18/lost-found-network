export const SENSITIVE_CATEGORIES = ['documents', 'wallet', 'jewelry'];

export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES ?? 6 * 1024 * 1024);
export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? 'public/uploads';
export const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function envInt(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const REPORT_RETENTION_DAYS = envInt('REPORT_RETENTION_DAYS', 90);
export const MESSAGE_RETENTION_DAYS = envInt('MESSAGE_RETENTION_DAYS', 14);
export const NOTIFICATION_RETENTION_DAYS = envInt('NOTIFICATION_RETENTION_DAYS', 30);
export const SESSION_TTL_HOURS = envInt('SESSION_TTL_HOURS', 72);
export const SESSION_COOKIE = 'lf_session';
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
