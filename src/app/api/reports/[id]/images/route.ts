import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, ApiError } from '@/lib/auth';
import { processImage, UploadError } from '@/lib/upload';

export const POST = withGuard(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report || report.userId !== user.id) throw new ApiError(404, 'Report not found');

    const existing = await prisma.reportImage.count({ where: { reportId: id } });
    if (existing >= 3) throw new ApiError(400, 'Maximum 3 photos per report');

    const form = await req.formData().catch(() => {
      throw new ApiError(400, 'Invalid form data');
    });
    const file = form.get('image');
    if (!(file instanceof File)) throw new ApiError(400, 'No image file provided');

    try {
      const { buffer, mimeType } = await processImage(file);
      const bytes = Uint8Array.from(buffer);
      const image = await prisma.reportImage.create({
        data: { reportId: id, data: bytes, mimeType, path: `media/pending` },
      });
      await prisma.reportImage.update({
        where: { id: image.id },
        data: { path: `media/${image.id}` },
      });
      return NextResponse.json(
        { image: { id: image.id, path: `/media/${image.id}` } },
        { status: 201 },
      );
    } catch (err) {
      if (err instanceof UploadError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      throw err;
    }
  },
  { bucket: 'upload', limit: 20 },
);
