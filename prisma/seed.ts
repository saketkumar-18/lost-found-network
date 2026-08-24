import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: 'electronics', name: 'Electronics', icon: 'smartphone', sort: 1 },
  { slug: 'wallet', name: 'Wallet', icon: 'wallet', sort: 2 },
  { slug: 'keys', name: 'Keys', icon: 'key', sort: 3 },
  { slug: 'documents', name: 'Documents', icon: 'file-text', sort: 4 },
  { slug: 'bags', name: 'Bags', icon: 'shopping-bag', sort: 5 },
  { slug: 'clothing', name: 'Clothing', icon: 'shirt', sort: 6 },
  { slug: 'jewelry', name: 'Jewelry', icon: 'gem', sort: 7 },
  { slug: 'pets', name: 'Pets', icon: 'paw-print', sort: 8 },
  { slug: 'vehicles', name: 'Vehicles', icon: 'car', sort: 9 },
  { slug: 'books', name: 'Books', icon: 'book-open', sort: 10 },
  { slug: 'accessories', name: 'Accessories', icon: 'watch', sort: 11 },
  { slug: 'other', name: 'Other', icon: 'package', sort: 12 },
];

// Shimla, HP sample data (approximate area coordinates)
const SAMPLE = {
  city: 'Shimla',
  areas: [
    { name: 'The Ridge', lat: 31.1048, lng: 77.1734 },
    { name: 'Mall Road', lat: 31.1054, lng: 77.172 },
    { name: 'Summer Hill', lat: 31.1186, lng: 77.1599 },
    { name: 'Jakhu', lat: 31.1089, lng: 77.1809 },
    { name: 'Annadale', lat: 31.1107, lng: 77.1669 },
    { name: 'Khalini', lat: 31.0989, lng: 77.1502 },
  ],
};

async function main() {
  console.log('Seeding categories...');
  for (const c of CATEGORIES) {
    await prisma.itemCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, sort: c.sort },
      create: c,
    });
  }

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@lostfound.local';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'ChangeMe_Admin123!';
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: 'ADMIN', isActive: true },
    create: {
      email: adminEmail,
      displayName: 'Administrator',
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: 'ADMIN',
    },
  });
  console.log(`Admin account ready: ${admin.email} (change password after first login)`);

  const count = await prisma.report.count();
  if (count > 0) {
    console.log(`Skip demo data: ${count} reports already exist.`);
    return;
  }

  console.log('Seeding demo user + reports...');
  const demo = await prisma.user.upsert({
    where: { email: 'demo@lostfound.local' },
    update: {},
    create: {
      email: 'demo@lostfound.local',
      displayName: 'Demo User',
      passwordHash: await bcrypt.hash('demo12345', 12),
    },
  });

  const cat = (slug: string) => CATEGORIES.find((x) => x.slug === slug)!;
  const round = (n: number) => Math.round(n * 100) / 100;
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);
  const expires = (d: number) => new Date(now.getTime() + d * 86400000);

  const reports = [
    {
      kind: 'LOST' as const,
      categoryId: cat('electronics').slug,
      title: 'Black Samsung Galaxy phone',
      description: 'Lost my Samsung Galaxy A54 near the Mall Road shops. Black case with a small sticker on the back.',
      color: 'black',
      brand: 'Samsung',
      model: 'Galaxy A54',
      distinguishing: 'small mountain sticker on back cover',
      area: SAMPLE.areas[1],
      daysAgo: 2,
      reward: 'Small reward offered',
    },
    {
      kind: 'FOUND' as const,
      categoryId: cat('electronics').slug,
      title: 'Samsung mobile found near Mall Road',
      description: 'Found a black Samsung smartphone on the benches close to central market area. Kept it safe.',
      color: 'black',
      brand: 'Samsung',
      area: SAMPLE.areas[1],
      daysAgo: 1,
      distinguishing: 'sticker on cover',
    },
    {
      kind: 'LOST' as const,
      categoryId: cat('wallet').slug,
      title: 'Brown leather wallet',
      description: 'Lost a brown leather wallet around The Ridge during evening walk. It had some cards inside.',
      color: 'brown',
      area: SAMPLE.areas[0],
      daysAgo: 5,
    },
    {
      kind: 'LOST' as const,
      categoryId: cat('keys').slug,
      title: 'House keys with red keychain',
      description: 'Dropped my keys somewhere between Summer Hill market and the taxi stand. Red keychain with a bell.',
      color: 'silver',
      area: SAMPLE.areas[2],
      daysAgo: 3,
      distinguishing: 'red keychain with bell',
    },
    {
      kind: 'FOUND' as const,
      categoryId: cat('bags').slug,
      title: 'Blue backpack found near Annadale',
      description: 'Found a blue school backpack near the Annadale parking area. Contains notebooks. Please describe contents to claim.',
      color: 'blue',
      area: SAMPLE.areas[4],
      daysAgo: 1,
    },
    {
      kind: 'FOUND' as const,
      categoryId: cat('documents').slug,
      title: 'Driving licence found at Jakhu',
      description: 'Found a driving licence near Jakhu trail entry. Handed it over to myself for safekeeping; contact to verify.',
      area: SAMPLE.areas[3],
      daysAgo: 4,
    },
  ];

  for (const r of reports) {
    await prisma.report.create({
      data: {
        kind: r.kind,
        userId: demo.id,
        categoryId: (await prisma.itemCategory.findUnique({ where: { slug: r.categoryId } }))!.id,
        title: r.title,
        description: r.description,
        color: r.color ?? null,
        brand: r.brand ?? null,
        model: r.model ?? null,
        distinguishing: r.distinguishing ?? null,
        rewardInfo: 'reward' in r ? (r.reward ?? null) : null,
        approxLat: round(r.area.lat + (Math.random() - 0.5) * 0.004),
        approxLng: round(r.area.lng + (Math.random() - 0.5) * 0.004),
        placeName: `Near ${r.area.name}`,
        area: r.area.name,
        city: SAMPLE.city,
        eventDate: daysAgo(r.daysAgo),
        expiresAt: expires(60),
      },
    });
  }

  console.log('Seeded demo reports.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
