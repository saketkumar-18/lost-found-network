import { spawn } from 'node:child_process';
import { execSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import net from 'node:net';

function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, '127.0.0.1');
  });
}

async function findFreePort(from: number, to: number): Promise<number> {
  for (let p = from; p <= to; p++) {
    if (await isPortFree(p)) return p;
  }
  throw new Error('No free port found');
}

let port: number | null = null;
let proc: ReturnType<typeof spawn> | null = null;

export async function setup() {
  // Load .env so the spawned dev server (and Prisma) can find DATABASE_URL etc.
  try {
    process.loadEnvFile('.env');
  } catch {
    // .env missing; rely on ambient environment (e.g. CI).
  }

  // The DB-backed rate limiter accumulates per-IP entries across runs,
  // which would make repeat test runs spuriously 429. Reset it first.
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    await prisma.rateLimitEntry.deleteMany({});
    await prisma.$disconnect();
  } catch {
    // DB not reachable in this environment; tests will surface it.
  }

  port = await findFreePort(3120, 3300);
  process.env.INTEGRATION_BASE_URL = `http://localhost:${port}`;
  // Test runs originate from one IP; lift per-bucket limits so the suite
  // isn't throttled. Production defaults stay conservative.
  const env = {
    ...process.env,
    PORT: String(port),
    RATE_LIMIT_AUTH: '200',
    RATE_LIMIT_MESSAGES: '200',
    RATE_LIMIT_REPORT_CREATE: '200',
    RATE_LIMIT_UPLOAD: '200',
    RATE_LIMIT_ABUSE: '200',
    RATE_LIMIT_ADMIN: '200',
    RATE_LIMIT_DEFAULT: '500',
  };
  proc = spawn('npx', ['next', 'dev', '-p', String(port)], {
    env,
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });

  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://localhost:${port}/api/health`);
      if (res.ok) return;
    } catch {
      // server not up yet
    }
    await sleep(1500);
  }
  throw new Error('Integration server did not start in time');
}

export async function teardown() {
  if (proc?.pid) {
    if (process.platform === 'win32') {
      try {
        execSync(`taskkill /pid ${proc.pid} /T /F`, { stdio: 'ignore' });
      } catch {
        proc.kill('SIGKILL');
      }
    } else {
      proc.kill('SIGTERM');
    }
    await sleep(800);
    proc = null;
  }
}
