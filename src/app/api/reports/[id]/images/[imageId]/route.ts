import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, ApiError } from '@/lib/auth';
import { deleteStoredImage } from '@/lib/upload';

export const DELETE = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string; imageId: string }> }) => {
    const { id, imageId } = await ctx.params;
    const user = await assertUser();

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report || report.userId !== user.id) throw new ApiError(404, 'Report not found');

    const image = await prisma.reportImage.findFirst({ where: { id: imageId, reportId: id } });
    if (!image) throw new ApiError(404, 'Image not found');

    await prisma.reportImage.delete({ where: { id: image.id } });
    await deleteStoredImage(image.path);
    return NextResponse.json({ ok: true });
  },
  { bucket: 'default' },
);
