import prisma from '../src/lib/db';

/**
 * Retention sweep job:
 * - deletes expired messages & conversations
 * - expires stale reports
 * - drops expired notifications and rate-limit entries
 * Run with: npx tsx scripts/sweep.ts  (or on a free-tier cron)
 */
const now = new Date();

const expiredConvos = await prisma.conversation.deleteMany({
  where: { expiresAt: { lt: now }, messages: { some: {} } },
});
console.log(`Deleted ${expiredConvos.count} expired conversations (auto-cleanup)`);

const staleConvos = await prisma.conversation.deleteMany({
  where: { lastMessageAt: { lt: new Date(now.getTime() - 14 * 86400000) } },
});
console.log(`Deleted ${staleConvos.count} stale conversations (14-day retention)`);

const expiredReports = await prisma.report.updateMany({
  where: { expiresAt: { lt: now }, status: { in: ['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED'] } },
  data: { status: 'EXPIRED' },
});
console.log(`Expired ${expiredReports.count} old reports`);

const expiredNotes = await prisma.notification.deleteMany({
  where: { expiresAt: { lt: now } },
});
console.log(`Deleted ${expiredNotes.count} expired notifications`);

const rateEntries = await prisma.rateLimitEntry.deleteMany({
  where: { windowStart: { lt: new Date(now.getTime() - 3600000) } },
});
console.log(`Deleted ${rateEntries.count} stale rate-limit entries`);

await prisma.$disconnect();
