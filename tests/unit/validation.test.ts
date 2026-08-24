import { describe, it, expect } from 'vitest';
import {
  lostReportSchema,
  registerSchema,
  messageSchema,
  reportFilterSchema,
  locationSchema,
} from '@/lib/validation';

describe('validation schemas', () => {
  it('register: rejects weak password and short name', () => {
    const weak = registerSchema.safeParse({
      email: 'a@b.com',
      displayName: 'A',
      password: 'Passw0rd123',
    });
    expect(weak.success).toBe(false);

    const strong = registerSchema.safeParse({
      email: 'A@B.com ',
      displayName: 'Adequate Name',
      password: 'Passw0rd123',
    });
    expect(strong.success).toBe(true);
    if (strong.success) {
      expect(strong.data.email).toBe('a@b.com');
      expect(strong.data.displayName).toBe('Adequate Name');
    }
  });

  it('lost report: enforces description length and future-date rejection', () => {
    const base = {
      categorySlug: 'electronics',
      title: 'A valid title',
      description: 'A'.repeat(19),
      location: { lat: 31.1, lng: 77.17 },
      placeName: 'Mall Road',
      city: 'Shimla',
      eventDate: new Date().toISOString(),
    };
    const short = lostReportSchema.safeParse(base);
    expect(short.success).toBe(false);

    const future = lostReportSchema.safeParse({
      ...base,
      description: 'A'.repeat(30),
      eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
    expect(future.success).toBe(false);

    const ok = lostReportSchema.safeParse({ ...base, description: 'B'.repeat(30) });
    expect(ok.success).toBe(true);
  });

  it('message: enforces length limits', () => {
    expect(messageSchema.safeParse({ body: '' }).success).toBe(false);
    expect(messageSchema.safeParse({ body: 'hello' }).success).toBe(true);
    expect(messageSchema.safeParse({ body: 'x'.repeat(2001) }).success).toBe(false);
  });

  it('report filter: coerces numbers and bounds radius/page', () => {
    const r = reportFilterSchema.safeParse({
      kind: 'LOST',
      radiusKm: '120',
      page: '3',
      limit: '12',
    });
    expect(r.success).toBe(false);

    const ok = reportFilterSchema.safeParse({ kind: 'ALL', radiusKm: '10', lat: '31.1', lng: '77.2' });
    expect(ok.success).toBe(true);
  });

  it('location: validates coordinate ranges', () => {
    expect(locationSchema.safeParse({ lat: 200, lng: 0 }).success).toBe(false);
    expect(locationSchema.safeParse({ lat: 31.1, lng: 77.1 }).success).toBe(true);
  });
});
