// Screenshot the sample at desktop and phone widths, including interactive states.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const pw = require(path.join(process.env.LOCALAPPDATA, 'npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright'));
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const out = path.join(root, 'screenshots');
fs.mkdirSync(out, { recursive: true });

const browser = await pw.chromium.launch({ channel: 'chrome' });
const pause = ms => new Promise(r => setTimeout(r, ms));

async function shoot(page, name) { await pause(900); await page.screenshot({ path: path.join(out, name + '.png') }); console.log(name); }
async function to(page, sel, offset = 0) {
  await page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + o); }, [sel, offset]);
  await pause(300);
  await page.evaluate(() => document.querySelectorAll('[data-rise]').forEach(e => e.classList.add('in')));
}

// Desktop
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await pause(1800);
  await shoot(page, 'desktop-01-hero');
  await page.click('.dish:nth-child(4)');
  await shoot(page, 'desktop-02-hero-buddha');
  await to(page, '#menu', -60);
  await page.click('[aria-controls="c-bowls"]');
  await page.click('[aria-controls="c-sm"]');
  await to(page, '#menu', -60);
  await page.hover('[aria-controls="c-sm"]');
  await shoot(page, 'desktop-03-menu');
  await to(page, '#bowl', -40);
  for (const v of ['Kale', 'Beets', 'Roasted sweet potato', 'Avocado', 'Hummus', 'Cashews']) await page.click(`input[value="${v}"]`, { force: true });
  await page.click('input[value="Tahini lemon"]', { force: true });
  await shoot(page, 'desktop-04-build-a-bowl');
  await to(page, '#juices', -60);
  await shoot(page, 'desktop-05-juices');
  await to(page, '#story', -20);
  await shoot(page, 'desktop-07-story');
  await to(page, '#visit');
  await shoot(page, 'desktop-08-visit');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await shoot(page, 'desktop-09-footer');
  await ctx.close();
}

// Phone
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await pause(1800);
  await shoot(page, 'phone-01-hero');
  await to(page, '#menu-title', -372);
  await shoot(page, 'phone-02-menu');
  await to(page, '#bowl', -10);
  await shoot(page, 'phone-03-build-a-bowl');
  await page.click('.s-base [data-next]');
  await pause(700);
  for (const v of ['Spinach', 'Black beans', 'Roasted corn', 'Guacamole']) await page.click(`input[value="${v}"]`, { force: true });
  await to(page, '.s-top', -12);
  await shoot(page, 'phone-04-toppings');
  await page.click('.s-top [data-next]');
  await pause(700);
  await to(page, '.s-dress', -260);
  await shoot(page, 'phone-05-your-bowl');
  await to(page, '#juices', -10);
  await shoot(page, 'phone-06-juices');
  await to(page, '#visit');
  await shoot(page, 'phone-07-visit');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await shoot(page, 'phone-08-footer');
  await ctx.close();
}
await browser.close();
