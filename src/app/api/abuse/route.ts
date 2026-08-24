import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { abuseReportSchema } from '@/lib/validation';
import { assertUser } from '@/lib/auth';

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const body = await parseJsonBody(req, zodValidate(abuseReportSchema));

    const recent = await prisma.abuseReport.count({
      where: { reporterId: user.id, createdAt: { gte: new Date(Date.now() - 3600000) } },
    });
    if (recent >= 10) {
      return NextResponse.json({ error: 'Too many abuse reports submitted. Try later.' }, { status: 429 });
    }

    await prisma.abuseReport.create({
      data: {
        reporterId: user.id,
        targetUserId: body.targetUserId ?? null,
        reportId: body.reportId ?? null,
        reason: body.reason,
        details: body.details,
      },
    });
    return NextResponse.json(
      { ok: true, message: 'Thank you. Our moderation team will review this report.' },
      { status: 201 },
    );
  },
  { bucket: 'abuse', limit: 20 },
);
