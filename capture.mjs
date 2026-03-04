/**
 * capture.mjs — Multi-section screenshot using Edge headless
 */
import { createServer } from 'http';
import { readFile, mkdir, readdir } from 'fs/promises';
import { extname, join } from 'path';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT_DIR = join(ROOT, 'temporary screenshots');

const sections = [
  { anchor: '', label: 'fullpage-final', height: 7000 },
];

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css',
  '.js': 'application/javascript', '.mjs': 'application/javascript',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
};

const server = createServer(async (req, res) => {
  const url = req.url === '/' ? '/index.html' : req.url;
  const fp = join(ROOT, url.split('?')[0]);
  const ext = extname(fp).toLowerCase();
  try {
    const content = await readFile(fp);
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(content);
  } catch {
    try {
      const fb = await readFile(join(ROOT, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fb);
    } catch {
      res.writeHead(404); res.end('Not found');
    }
  }
});

server.listen(3001, '127.0.0.1', async () => {
  console.log('Server up at http://localhost:3001');
  await mkdir(OUT_DIR, { recursive: true });

  const existing = await readdir(OUT_DIR).catch(() => []);
  const nums = existing.map(f => {
    const m = f.match(/^screenshot-(\d+)/);
    return m ? parseInt(m[1]) : 0;
  }).filter(n => n > 0);
  let next = nums.length ? Math.max(...nums) + 1 : 1;

  async function capture(url, label, height = 900) {
    const filename = `screenshot-${next++}-${label}.png`;
    const outPath = join(OUT_DIR, filename);
    return new Promise((resolve) => {
    execFile(EDGE, [
        '--headless=new', '--disable-gpu', '--no-sandbox',
        '--hide-scrollbars', `--window-size=1440,${height}`,
        `--screenshot=${outPath}`, url,
      ], { timeout: 15000 }, (err) => {
        console.log(err ? `  ✗ ${label}: ${err.message}` : `  ✓ ${filename}`);
        resolve();
      });
    });
  }

  // Wait for server ready
  await new Promise(r => setTimeout(r, 1500));

  console.log('Taking screenshots...');
  for (const { anchor, label, height } of sections) {
    await capture(`http://localhost:3001/?preview=1${anchor}`, label, height);
    await new Promise(r => setTimeout(r, 800));
  }

  console.log('Done.');
  server.close();
  process.exit(0);
});
