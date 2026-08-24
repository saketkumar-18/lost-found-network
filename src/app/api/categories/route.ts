import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET() {
  const categories = await prisma.itemCategory.findMany({
    where: { active: true },
    orderBy: { sort: 'asc' },
  });
  return NextResponse.json({ categories });
}
