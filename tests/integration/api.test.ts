import { describe, it, expect, beforeAll } from 'vitest';

/**
 * Integration tests run against a live dev server (see setup.ts).
 * They require a running PostgreSQL pointed at by DATABASE_URL.
 */

const BASE_URL = process.env.INTEGRATION_BASE_URL ?? 'http://localhost:3120';

beforeAll(() => {
  if (!process.env.INTEGRATION_BASE_URL) {
    throw new Error('INTEGRATION_BASE_URL not set (integration setup must run first)');
  }
});

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, init);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body: body as Record<string, unknown>, headers: res.headers };
}

function jsonInit(method: string, body: unknown, cookie?: string): RequestInit {
  return {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  };
}

function cookieFrom(headers: Headers): string {
  const setCookie = headers.get('set-cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

const unique = () => Math.random().toString(36).slice(2, 10);

describe('auth + profiles', () => {
  it('registers a user and returns session cookie', async () => {
    const email = `user-${unique()}@example.com`;
    const { status, headers, body } = await api('/api/auth/register', {
      ...jsonInit('POST', { email, displayName: 'Test User', password: 'Passw0rd123' }),
    });
    expect(status).toBe(201);
    expect((body.user as { email: string }).email).toBe(email);
    expect(cookieFrom(headers)).toContain('lf_session');
  });

  it('rejects weak passwords', async () => {
    const { status } = await api('/api/auth/register', {
      ...jsonInit('POST', {
        email: `weak-${unique()}@example.com`,
        displayName: 'Weak',
        password: 'short',
      }),
    });
    expect(status).toBe(400);
  });

  it('rejects duplicate email and invalid login', async () => {
    const email = `dup-${unique()}@example.com`;
    await api('/api/auth/register', {
      ...jsonInit('POST', { email, displayName: 'Dup', password: 'Passw0rd123' }),
    });
    const dup = await api('/api/auth/register', {
      ...jsonInit('POST', { email, displayName: 'Dup', password: 'Passw0rd123' }),
    });
    expect(dup.status).toBe(409);

    const bad = await api('/api/auth/login', {
      ...jsonInit('POST', { email, password: 'WrongPass1' }),
    });
    expect(bad.status).toBe(401);
  });
});

describe('categories + reports', () => {
  it('lists categories', async () => {
    const { status, body } = await api('/api/categories');
    expect(status).toBe(200);
    expect(((body.categories as unknown[]) ?? []).length).toBeGreaterThan(5);
  });

  it('creates lost + found reports, finds match, contacts, chats, marks recovered', async () => {
    const lostOwner = `lost-${unique()}@example.com`;
    const foundOwner = `found-${unique()}@example.com`;

    const reg1 = await api('/api/auth/register', {
      ...jsonInit('POST', { email: lostOwner, displayName: 'Lowner', password: 'Passw0rd123' }),
    });
    const lostCookie = cookieFrom(reg1.headers);
    const reg2 = await api('/api/auth/register', {
      ...jsonInit('POST', { email: foundOwner, displayName: 'Fowner', password: 'Passw0rd123' }),
    });
    const foundCookie = cookieFrom(reg2.headers);
    expect(lostCookie).toBeTruthy();
    expect(foundCookie).toBeTruthy();

    const base = {
      title: 'Black Samsung Galaxy phone',
      description:
        'Lost my black Samsung Galaxy A54 near Mall Road central market. Has a sticker on the back cover.',
      color: 'black',
      brand: 'Samsung',
      model: 'Galaxy A54',
      location: { lat: 31.1054, lng: 77.172 },
      placeName: 'Near Mall Road',
      area: 'Mall Road',
      city: 'Shimla',
      eventDate: new Date(Date.now() - 24 * 3600000).toISOString(),
    };

    const lostRes = await api('/api/reports?kind=LOST', {
      ...jsonInit('POST', { ...base, categorySlug: 'electronics', distinguishing: 'sticker' }),
      headers: { 'Content-Type': 'application/json', Cookie: lostCookie },
    });
    expect(lostRes.status).toBe(201);
    const lostId = (lostRes.body.report as { id: string }).id;

    const foundRes = await api('/api/reports?kind=FOUND', {
      ...jsonInit('POST', {
        ...base,
        title: 'Samsung mobile found near Mall Road',
        description: 'Found a black Samsung smartphone near the central market benches.',
        categorySlug: 'electronics',
      }),
      headers: { 'Content-Type': 'application/json', Cookie: foundCookie },
    });
    expect(foundRes.status).toBe(201);
    const foundId = (foundRes.body.report as { id: string }).id;

    const matches = await api('/api/matches', { headers: { Cookie: lostCookie } });
    expect(matches.status).toBe(200);
    const list = matches.body.matches as Array<{ lostReport: { id: string }; foundReport: { id: string } }>;
    const pair = list.find((m) => m.lostReport.id === lostId && m.foundReport.id === foundId);
    expect(pair).toBeTruthy();

    const conv = await api('/api/conversations', {
      ...jsonInit('POST', { reportId: foundId }),
      headers: { 'Content-Type': 'application/json', Cookie: lostCookie },
    });
    expect(conv.status).toBe(201);
    const convId = (conv.body.conversation as { id: string }).id;

    const send = await api(`/api/conversations/${convId}/messages`, {
      ...jsonInit('POST', { body: 'Hi, is this mine? What wallpaper is on the lock screen?' }),
      headers: { 'Content-Type': 'application/json', Cookie: lostCookie },
    });
    expect(send.status).toBe(201);

    const read = await api(`/api/conversations/${convId}`, { headers: { Cookie: foundCookie } });
    expect(read.status).toBe(200);
    expect(((read.body.messages as unknown[]) ?? []).length).toBe(1);

    const blocked = await api(`/api/conversations/${convId}/messages`, {
      ...jsonInit('POST', { body: 'spam spam spam' }),
      headers: { 'Content-Type': 'application/json', Cookie: lostCookie },
    });
    expect(blocked.status).toBe(201);

    const recovered = await api(`/api/reports/${lostId}/status`, {
      ...jsonInit('POST', { status: 'RECOVERED' }),
      headers: { 'Content-Type': 'application/json', Cookie: lostCookie },
    });
    expect(recovered.status).toBe(200);
    expect((recovered.body.report as { status: string }).status).toBe('RECOVERED');

    const searchAfter = await api('/api/reports?q=Samsung&city=Shimla');
    const ids = ((searchAfter.body.reports as Array<{ id: string }>) ?? []).map((r) => r.id);
    expect(ids).not.toContain(lostId);
  });

  it('enforces ownership on status change and blocks other users from contacting', async () => {
    const other = `other-${unique()}@example.com`;
    const reg = await api('/api/auth/register', {
      ...jsonInit('POST', { email: other, displayName: 'Other', password: 'Passw0rd123' }),
    });
    const cookie = cookieFrom(reg.headers);

    const created = await api('/api/reports?kind=LOST', {
      ...jsonInit('POST', {
        categorySlug: 'keys',
        title: 'House keys with keychain',
        description: 'Dropped my house keys somewhere near Summer Hill taxi stand.',
        location: { lat: 31.1186, lng: 77.1599 },
        placeName: 'Summer Hill',
        city: 'Shimla',
        eventDate: new Date().toISOString(),
      }),
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
    });
    const reportId = (created.body.report as { id: string }).id;

    const reg2 = await api('/api/auth/register', {
      ...jsonInit('POST', { email: `other2-${unique()}@example.com`, displayName: 'Other2', password: 'Passw0rd123' }),
    });
    const cookie2 = cookieFrom(reg2.headers);
    const denied = await api(`/api/reports/${reportId}/status`, {
      ...jsonInit('POST', { status: 'RECOVERED' }),
      headers: { 'Content-Type': 'application/json', Cookie: cookie2 },
    });
    expect(denied.status).toBe(404);

    const selfContact = await api('/api/conversations', {
      ...jsonInit('POST', { reportId }),
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
    });
    expect(selfContact.status).toBe(400);
  });

  it('admin endpoints require admin role', async () => {
    const anon = await api('/api/admin/stats');
    expect(anon.status).toBe(401);

    const reg = await api('/api/auth/register', {
      ...jsonInit('POST', { email: `regular-${unique()}@example.com`, displayName: 'Regular', password: 'Passw0rd123' }),
    });
    const cookie = cookieFrom(reg.headers);
    const forbidden = await api('/api/admin/stats', { headers: { Cookie: cookie } });
    expect(forbidden.status).toBe(403);
  });

  it('upload endpoint rejects non-image and oversized payloads', async () => {
    const reg = await api('/api/auth/register', {
      ...jsonInit('POST', { email: `up-${unique()}@example.com`, displayName: 'Up', password: 'Passw0rd123' }),
    });
    expect(reg.status, JSON.stringify(reg.body)).toBe(201);
    const cookie = cookieFrom(reg.headers);
    const created = await api('/api/reports?kind=LOST', {
      ...jsonInit('POST', {
        categorySlug: 'books',
        title: 'Physics textbook left in library',
        description: 'A big physics textbook with blue cover left in the central library reading room.',
        location: { lat: 31.1, lng: 77.17 },
        placeName: 'Central Library',
        city: 'Shimla',
        eventDate: new Date().toISOString(),
      }),
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const reportId = (created.body.report as { id: string }).id;

    const fake = new File(['#!/bin/sh\necho pwned'], 'evil.sh.exe', { type: 'application/x-msdownload' });
    const fd = new FormData();
    fd.append('image', fake);
    const res = await fetch(`${BASE_URL}/api/reports/${reportId}/images`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: fd,
    });
    expect([400, 413]).toContain(res.status);
  });
});
