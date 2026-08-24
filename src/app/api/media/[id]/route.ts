import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

const MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
};

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const image = await prisma.reportImage.findUnique({ where: { id } });
  if (!image || !image.data) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const mimeType = MIME_TYPES[image.mimeType] ?? 'image/jpeg';
  return new NextResponse(new Uint8Array(image.data), {    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
