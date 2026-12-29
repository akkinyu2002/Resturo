/**
 * generate-qr.js — Batch CLI QR PNG generator using the `qrcode` package.
 * Usage:
 *   BASE_URL=https://your-domain.vercel.app node scripts/generate-qr.js
 */
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';

const BASE_URL = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const STORE_PATH = path.resolve(process.cwd(), '.data', 'restaurant-store.json');
const OUT_DIR = path.resolve(process.cwd(), 'qr-output');

async function main() {
  if (!fs.existsSync(STORE_PATH)) {
    console.error('No table store found at .data/restaurant-store.json. Start the app once first.');
    process.exit(1);
  }

  const db = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const table of db.tables) {
    if (!table.active) continue;
    const url = `${BASE_URL}/t/${table.unique_token}`;
    const outPath = path.join(OUT_DIR, `table-${table.table_number}.png`);
    await QRCode.toFile(outPath, url, {
      width: 600,
      margin: 2,
      color: { dark: '#1F1F1D', light: '#FFFFFF' },
    });
    console.log(`Generated ${outPath} -> ${url}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
