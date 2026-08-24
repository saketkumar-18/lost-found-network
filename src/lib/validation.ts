import { z } from 'zod';
import { isValidCoordinate } from './geo';

const trimmedLowerEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(180);

export const registerSchema = z.object({
  email: trimmedLowerEmail,
  displayName: z.string().min(2, 'Name must be at least 2 characters').max(40),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email: trimmedLowerEmail,
  password: z.string().min(1).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[a-z]/)
    .regex(/[A-Z]/)
    .regex(/[0-9]/),
});

const coordinate = { lat: z.number(), lng: z.number() };

export const locationSchema = z
  .object(coordinate)
  .refine((p) => isValidCoordinate(p.lat, p.lng), 'Invalid coordinates');

export const reportBaseSchema = z.object({
  categorySlug: z.string().min(1).max(60),
  title: z.string().min(5, 'Title must be at least 5 characters').max(120),
  description: z.string().min(20, 'Please describe the item (min 20 chars)').max(2000),
  color: z.string().max(40).optional(),
  brand: z.string().max(60).optional(),
  model: z.string().max(80).optional(),
  distinguishing: z.string().max(500).optional(),
  location: locationSchema,
  placeName: z.string().min(2, 'Please add an approximate place').max(120),
  area: z.string().max(80).optional(),
  city: z.string().min(2).max(80),
  eventDate: z.coerce.date().refine((d) => d <= new Date(Date.now() + 60_000), {
    message: 'Date cannot be in the future',
  }),
});

export const lostReportSchema = reportBaseSchema.extend({
  rewardInfo: z.string().max(200).optional(),
});

export const foundReportSchema = reportBaseSchema.extend({});

export const reportFilterSchema = z.object({
  q: z.string().max(120).optional(),
  kind: z.enum(['LOST', 'FOUND', 'ALL']).optional(),
  category: z.string().max(60).optional(),
  city: z.string().max(80).optional(),
  area: z.string().max(80).optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().min(0.5).max(50).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  sort: z.enum(['recent', 'distance']).optional(),
  page: z.coerce.number().int().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const messageSchema = z.object({
  body: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message is too long (max 2000 characters)'),
});

export const conversationCreateSchema = z.object({
  reportId: z.string().min(1),
  matchId: z.string().optional(),
});

export const abuseReportSchema = z.object({
  targetUserId: z.string().optional(),
  reportId: z.string().optional(),
  reason: z.enum(['SPAM', 'FRAUD', 'HARASSMENT', 'INAPPROPRIATE', 'PHISHING', 'OTHER']),
  details: z.string().min(10, 'Please provide at least 10 characters of detail').max(1000),
});

export const blockUserSchema = z.object({
  blockedUserId: z.string().min(1),
});

export const reportStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED', 'RECOVERED', 'CLOSED', 'EXPIRED']),
});

export const adminPatchReportSchema = z.object({
  isHidden: z.boolean().optional(),
  status: z
    .enum(['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED', 'RECOVERED', 'CLOSED', 'EXPIRED'])
    .optional(),
});

export const adminAbuseDecisionSchema = z.object({
  decision: z.enum(['DISMISSED', 'ACTION_TAKEN']),
  action: z
    .enum(['WARN_USER', 'REMOVE_IMAGE', 'HIDE_REPORT', 'DELETE_REPORT', 'SUSPEND_USER', 'NOTE'])
    .optional(),
  note: z.string().max(1000).optional(),
});
