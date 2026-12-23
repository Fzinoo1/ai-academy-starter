// Saves pictures of the site for the README and for checking by eye.
// Usage: npm run screenshots            (README picture only)
//        npm run screenshots -- folder  (every page, phone and desktop)
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { serve } from './serve.js';

const folder = process.argv[2];
const site = await serve();
const browser = await chromium.launch();

async function shoot(page, path, file, fullPage) {
  await page.goto(site.url + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: file, fullPage });
}

if (folder) {
  await mkdir(folder, { recursive: true });
  for (const [name, width, height] of [['phone', 360, 740], ['desktop', 1280, 860]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    for (const path of ['index', 'pathways', 'module', 'assessment', 'prompts', 'facilitator', 'champions', 'measurement', 'sources']) {
      await shoot(page, `${path}.html`, join(folder, `${path}-${name}.png`), true);
    }
  }
} else {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.5 });
  await shoot(page, 'index.html', 'docs/screenshot.png', false);
}
await browser.close();
await site.close();
