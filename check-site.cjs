const { execSync } = require('node:child_process');
const arg = JSON.stringify({ site_id: '16dad7d9-e9d4-41a0-b854-05106e239fac' });
try {
  const out = execSync(`netlify api getSite --data '${arg}'`, { encoding: 'utf8' });
  console.log(out.slice(0, 1200));
} catch (e) {
  console.log('ERR:', e.stdout?.slice(0, 500) ?? e.message);
}
