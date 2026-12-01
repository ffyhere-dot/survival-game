// Play Emberfall Vale in headless Chromium: load each ?shot= scene, wait for
// __shotReady, screenshot it as a PNG into screenshots/, and report console
// errors and network requests. Then load the plain game, play a few seconds, and
// exercise the loop (move, gather, build) to catch runtime errors.
import { chromium } from '/home/hatch/workspace/makefun/token-radar/node_modules/playwright-core/index.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

const PORT = 8932;
const REPO = '/home/hatch/workspace/makefun/survival-game';
const OUT = `${REPO}/screenshots`;
mkdirSync(OUT, { recursive: true });

const server = spawn('node', ['serve.ts', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((resolve) => {
  server.stdout.on('data', () => resolve());
  setTimeout(resolve, 3000);
});

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const requests = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('pageerror', (err) => errors.push(String(err)));
page.on('request', (req) => requests.push(req.url()));

const shots = [
  { name: '1-day.png', query: '?shot=day&seed=7' },
  { name: '2-night.png', query: '?shot=night&seed=7' },
  { name: '3-cook.png', query: '?shot=cook&seed=7' },
  { name: '4-dawn.png', query: '?shot=dawn&seed=7' },
];
for (const s of shots) {
  await page.goto(`http://127.0.0.1:${PORT}/${s.query}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 30000 });
  } catch {
    console.log(s.name, 'TIMEOUT waiting for __shotReady');
    continue;
  }
  await page.waitForTimeout(200);
  const buf = await page.screenshot({ type: 'png' });
  writeFileSync(`${OUT}/${s.name}`, buf);
  console.log(s.name, buf.length, 'bytes');
}

// Live game: start it, walk, gather, build, and watch for errors.
await page.goto(`http://127.0.0.1:${PORT}/?seed=7`, { waitUntil: 'load' });
await page.waitForTimeout(1000);
await page.keyboard.press('Space');
await page.waitForTimeout(500);
await page.keyboard.down('KeyD');
await page.waitForTimeout(1200);
await page.keyboard.up('KeyD');
await page.keyboard.down('KeyE');
await page.waitForTimeout(1500);
await page.keyboard.up('KeyE');
const live = await page.evaluate(() => {
  const c = document.getElementById('game');
  return { canvas: !!c, width: c?.width, height: c?.height, status: document.getElementById('status')?.textContent };
});
console.log('live game state:', JSON.stringify(live));
await page.waitForTimeout(2000);

const external = requests.filter((u) => !u.startsWith('http://127.0.0.1:'));
console.log('total requests:', requests.length);
console.log('external requests:', external.length ? external : 'none');
console.log('console errors:', errors.length ? errors : 'none');
await browser.close();
server.kill();
console.log('done');
