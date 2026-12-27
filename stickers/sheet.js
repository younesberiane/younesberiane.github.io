// node sheet.js OUTDIR : opens sheet.html in Edge, writes stickers.png (to look at), stickers.webp and stickers.json
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');
(async () => {
  const out = process.argv[2], here = __dirname;
  const data = JSON.parse(fs.readFileSync(__dirname+'/../data.json', 'utf8'));
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.addInitScript(s => { window.STARS = s; }, data.stars);
  await p.goto(pathToFileURL(path.join(here, 'sheet.html')).href);
  await p.waitForFunction(() => /^(ready|error)/.test(document.title), null, { timeout: 110000 });
  console.log(await p.title());
  const r = await p.evaluate(() => { const c = document.getElementById('out'); return { png: c.toDataURL('image/png'), webp: c.toDataURL('image/webp', .84), lossless: c.toDataURL('image/webp', 1), small: (() => { const d = document.createElement('canvas'); d.width = c.width / 2; d.height = c.height / 2; const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); return d.toDataURL('image/webp', .84); })(), out: window.OUT }; });
  fs.writeFileSync(path.join(out, 'stickers-s.webp'), Buffer.from(r.small.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(out, 'stickers.lossless.webp'), Buffer.from(r.lossless.split(',')[1], 'base64'));
  for (const k of ['png', 'webp']) fs.writeFileSync(path.join(out, 'stickers.' + k), Buffer.from(r[k].split(',')[1], 'base64'));
  fs.writeFileSync(path.join(out, 'stickers.json'), JSON.stringify(r.out));
  const el = await p.$('#out'); await el.screenshot({ path: path.join(out, 'sheet_look.png') });
  console.log(r.out.w, r.out.h, r.out.s.length, 'webp', Math.round(r.webp.length * .75 / 1024) + ' KB', 'lossless', Math.round(r.lossless.length * .75 / 1024) + ' KB', 'png', Math.round(r.png.length * .75 / 1024) + ' KB');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
