const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.itemCategory.count().then(c => { console.log('categories count:', c); return p.$disconnect(); }).catch(e => { console.log('ERROR:', e.message); process.exit(1); });
