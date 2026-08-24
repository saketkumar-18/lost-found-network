import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const outDir = 'public/icons';
fs.mkdirSync(outDir, { recursive: true });

function svg(size, maskable = false) {
  const pad = maskable ? size * 0.22 : size * 0.08;
  const r = (size - pad * 2) / 2;
  const cx = size / 2;
  return Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="#0d9488"/>
  <circle cx="${cx}" cy="${cx}" r="${r}" fill="#ffffff" opacity="0.15"/>
  <g fill="#ffffff" font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle">
    <text x="${cx}" y="${cx - r * 0.15}" font-size="${size * 0.26}">L</text>
    <text x="${cx}" y="${cx + r * 0.5}" font-size="${size * 0.13}" fill="#ccfbf1">&amp;</text>
    <text x="${cx}" y="${cx + r * 0.95}" font-size="${size * 0.26}">F</text>
  </g>
</svg>`);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-512.png', 512, true],
  ['favicon-32.png', 32, false],
  ['apple-touch-icon.png', 180, false],
];

for (const [name, size, maskable] of targets) {
  await sharp(svg(size, maskable)).png().toFile(path.join(outDir, name));
  console.log('generated', name, size);
}
