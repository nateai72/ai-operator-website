/**
 * screenshot.mjs — Full-page screenshot utility using Edge headless
 * Usage: node screenshot.mjs <url> [label]
 *
 * Saves to ./temporary screenshots/screenshot-N[-label].png
 */

import { execFile } from 'child_process';
import { readdir, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT_DIR = join(__dirname, 'temporary screenshots');

const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';

await mkdir(OUT_DIR, { recursive: true });

// Find next screenshot number
const existing = await readdir(OUT_DIR).catch(() => []);
const nums = existing
  .map(f => parseInt(f.match(/^screenshot-(\d+)/)?.[1] ?? '0'))
  .filter(n => !isNaN(n));
const next = nums.length ? Math.max(...nums) + 1 : 1;

const filename = label ? `screenshot-${next}-${label}.png` : `screenshot-${next}.png`;
const outPath = join(OUT_DIR, filename);

// Use a tall viewport to capture more content
const args = [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--hide-scrollbars',
  '--disable-web-security',
  `--window-size=1440,5000`,
  `--screenshot=${outPath}`,
  url,
];

console.log(`Capturing ${url} → ${filename}`);

await new Promise((resolve, reject) => {
  execFile(EDGE, args, { timeout: 20000 }, (err, stdout, stderr) => {
    if (err) reject(err);
    else resolve();
  });
});

console.log(`Saved: ${outPath}`);
