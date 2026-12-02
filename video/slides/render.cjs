/* Carousel slides: node video/slides/render.cjs <slides.json> <outdir>
   Each slide = { pill, h (HTML: <span class="r"> for red lines), sub, next, n, of, top, scene } → a 1080×1920 PNG (3D scene + type). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), http = require('http');
(async () => {
  const [, , specPath, outDir] = process.argv;
  const slides = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  // module imports need http(s), not file:// → a tiny static server over video/
  const root = path.resolve(__dirname, '..');
  const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    const ext = path.extname(f); s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  for (let i = 0; i < slides.length; i++) {
    await page.goto(`http://127.0.0.1:${port}/slides/${slides[i].page || 'slide.html'}?s=${encodeURIComponent(JSON.stringify(slides[i]))}`);
    await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
    const out = path.join(outDir, `slide-${String(i + 1).padStart(2, '0')}.png`);
    await page.screenshot({ path: out }); console.log('wrote', out);
  }
  await browser.close(); srv.close();
})();
