const { chromium } = require('playwright');
const path = require('path');
const fs=require('fs');const U=f=>'data:font/woff2;base64,'+fs.readFileSync(__dirname+'/'+f).toString('base64');
const OUT = process.argv[2];

const RED = '#9e2a2b';

// Background "light" motifs, all monochrome, rendered as layered gradients/SVG.
const bg = {
  spot: `<div class="l" style="background:
      radial-gradient(ellipse 38% 30% at 50% 78%, rgba(255,255,255,.16), transparent 70%),
      conic-gradient(from 168deg at 50% -8%, transparent 0deg, rgba(255,255,255,.10) 10deg, rgba(255,255,255,.13) 12deg, rgba(255,255,255,.10) 14deg, transparent 24deg);
      filter:blur(14px)"></div>`,
  streaks: `<svg class="l" viewBox="0 0 1080 1920" style="filter:blur(10px)">
      ${[...Array(9)].map((_, i) => `<line x1="${-200 + i * 120}" y1="${1900 - i * 40}" x2="${700 + i * 140}" y2="${900 - i * 70}" stroke="rgba(255,255,255,${0.03 + (i % 3) * 0.025})" stroke-width="${10 + (i % 4) * 12}"/>`).join('')}
    </svg>
    <div class="l" style="background:radial-gradient(ellipse 50% 30% at 30% 80%, rgba(255,255,255,.08), transparent 70%)"></div>`,
  bulb: `<div class="l" style="background:
      radial-gradient(circle at 50% 6%, rgba(255,255,255,.55) 0 6px, rgba(255,255,255,.12) 40px, transparent 380px),
      radial-gradient(ellipse 45% 18% at 50% 92%, rgba(255,255,255,.07), transparent 70%)"></div>`,
  beam: `<div class="l" style="background:linear-gradient(100deg, transparent 44%, rgba(255,255,255,.09) 49%, rgba(255,255,255,.12) 50%, rgba(255,255,255,.09) 51%, transparent 56%);filter:blur(18px);transform:rotate(-8deg) scale(1.3)"></div>
    <svg class="l" viewBox="0 0 1080 1920">${[...Array(140)].map(() => {
      const y = Math.random() * 1920, x = 540 + (Math.random() - .5) * 260 + (960 - y) * 0.14;
      return `<circle cx="${x}" cy="${y}" r="${Math.random() * 2.2 + .4}" fill="rgba(255,255,255,${Math.random() * .35 + .05})"/>`;
    }).join('')}</svg>`,
  ropes: `<svg class="l" viewBox="0 0 1080 1920" style="filter:blur(7px)">
      ${[1430, 1590, 1750].map((y, i) => `<path d="M-50 ${y} Q540 ${y + 40} 1130 ${y - 10}" stroke="rgba(255,255,255,${0.10 + i * 0.03})" stroke-width="${16 + i * 6}" fill="none"/>`).join('')}
    </svg>
    <div class="l" style="background:radial-gradient(ellipse 60% 35% at 75% 40%, rgba(255,255,255,.06), transparent 70%)"></div>`,
  slit: `<div class="l" style="background:linear-gradient(90deg, transparent 63%, rgba(255,255,255,.10) 66%, rgba(255,255,255,.14) 67%, rgba(255,255,255,.10) 68%, transparent 71%);filter:blur(12px)"></div>
    <div class="l" style="background:radial-gradient(ellipse 30% 14% at 67% 96%, rgba(255,255,255,.10), transparent 70%)"></div>`,
  ring: `<div class="l" style="background:
      radial-gradient(ellipse 55% 16% at 50% 72%, rgba(255,255,255,.14), transparent 70%),
      conic-gradient(from 166deg at 50% -6%, transparent 0deg, rgba(255,255,255,.07) 12deg, rgba(255,255,255,.07) 16deg, transparent 28deg);filter:blur(16px)"></div>
    <svg class="l" viewBox="0 0 1080 1920" style="filter:blur(12px)">
      ${[1680, 1800].map((y, i) => `<path d="M-50 ${y} Q540 ${y - 60} 1130 ${y}" stroke="rgba(255,255,255,${0.12 + i * 0.04})" stroke-width="${26 + i * 10}" fill="none"/>`).join('')}
    </svg>`,
};

const r = (w) => `<em>${w}</em>`;
const slides = [
  { bg: 'spot', pos: 'top', html: `
      <h1 class="cover">What level<br>of ${r('calm')}<br>are you?</h1>
      <p class="hook">Most people are stuck at level 2.</p>` },
  { bg: 'streaks', html: `
      <p class="lvl">Level 1</p><h2>The ${r('Reactor')}.</h2>
      <p>Someone tells you to calm down.<br>You're louder before they've<br>finished the sentence.</p>
      <p>Your mood belongs to whoever's<br>in front of you.</p>
      <p class="turn">Most people grow out of this.<br>Into something that only looks better.</p>` },
  { bg: 'bulb', html: `
      <p class="lvl">Level 2</p><h2>The Swallower.</h2>
      <p>You don't say a word.<br>Then you replay it in the shower<br>for three days.</p>
      <p>Quiet outside. War inside.</p>
      <p class="big">People call this calm.<br>It's just ${r('delayed')}.</p>` },
  { bg: 'beam', html: `
      <p class="lvl">Level 3</p><h2>The ${r('Noticer')}.</h2>
      <p>The anger rises and you catch it.</p>
      <p class="quote">“I’m getting angry.”</p>
      <p>That's the whole level.</p>
      <p class="turn">Naming it puts a gap between<br>what you feel and what you do.</p>` },
  { bg: 'ropes', pos: 'top', html: `
      <p class="lvl">Level 4</p><h2>The Chooser.</h2>
      <p>You still feel all of it.<br>It just doesn't get a ${r('vote')}.</p>
      <p>Is this worth your words?<br>Your night? Your energy?</p>
      <p class="big">Usually not.</p>` },
  { bg: 'slit', html: `
      <p class="lvl">Level 5</p><h2>The ${r('Unreadable')}.</h2>
      <p>They push.<br>Nothing moves on your face.</p>
      <p class="big">Not because you feel nothing.</p>
      <p>Because you've felt it enough times<br>that it doesn't run you anymore.</p>` },
  { bg: 'ring', pos: 'top', html: `
      <h1 class="close">Calm isn't<br>a ${r('personality')}.</h1>
      <p class="big">It's trained. Same as a jab.</p>
      <p class="q">Which level are you, honestly?</p>` },
];

const css = `
@font-face{font-family:C;src:url(${U('cormorant-garamond-latin-500-normal.woff2')});font-weight:500}
@font-face{font-family:C;src:url(${U('cormorant-garamond-latin-600-normal.woff2')});font-weight:600}
@font-face{font-family:C;src:url(${U('cormorant-garamond-latin-500-italic.woff2')});font-weight:500;font-style:italic}
@font-face{font-family:C;src:url(${U('cormorant-garamond-latin-600-italic.woff2')});font-weight:600;font-style:italic}
@font-face{font-family:I;src:url(${U('inter-latin-400-normal.woff2')});font-weight:400}
@font-face{font-family:I;src:url(${U('inter-latin-500-normal.woff2')});font-weight:500}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:#0b0b0b;overflow:hidden}
.s{position:relative;width:1080px;height:1920px;color:#ecebe7;font-family:C,serif}
.l{position:absolute;inset:0;width:100%;height:100%}
.vig{position:absolute;inset:0;background:radial-gradient(ellipse 85% 70% at 50% 50%, transparent 40%, rgba(0,0,0,.75) 100%)}
.grain{position:absolute;inset:0;opacity:.16;mix-blend-mode:overlay}
.txt{position:absolute;left:110px;right:110px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:44px}
.txt.top{justify-content:flex-start;padding-top:330px}
em{color:${RED};font-style:italic;font-weight:600}
h1{font-weight:500;line-height:.98;letter-spacing:-1px}
h1.cover{font-size:150px}
h1.close{font-size:128px}
h2{font-size:112px;font-weight:500;line-height:1;margin-top:-20px;letter-spacing:-.5px}
p{font-size:52px;line-height:1.28;font-weight:500;color:rgba(236,235,231,.88)}
.lvl{font-family:I;font-size:26px;letter-spacing:9px;text-transform:uppercase;color:rgba(236,235,231,.55)}
.hook{font-size:58px;font-style:italic;color:rgba(236,235,231,.75);margin-top:10px}
.big{font-size:70px;line-height:1.12;color:#f3f2ee;font-weight:600}
.turn{font-size:46px;font-style:italic;color:rgba(236,235,231,.62);margin-top:14px}
.quote{font-size:68px;font-style:italic;color:#f3f2ee}
.q{font-size:54px;font-style:italic;color:rgba(236,235,231,.8);margin-top:60px}
.counter{position:absolute;top:96px;right:96px;font-family:I;font-size:28px;letter-spacing:3px;color:rgba(236,235,231,.55)}
.logo{position:absolute;right:96px;bottom:150px;width:120px;height:120px;border-radius:50%;border:2px solid rgba(236,235,231,.7);display:flex;align-items:center;justify-content:center;font-family:C;font-weight:600;font-style:italic;font-size:34px;color:#ecebe7;background:rgba(11,11,11,.55)}
`;

const grain = `<svg class="grain" viewBox="0 0 1080 1920"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const html = `<!DOCTYPE html><html><head><style>${css}</style></head><body><div class="s">
      ${bg[s.bg]}<div class="vig"></div>${grain}
      <div class="counter">${i + 1}/7</div>
      <div class="txt ${s.pos || ''}">${s.html}</div>
      <div class="logo">geshv1</div>
    </div></body></html>`;
    await p.setContent(html, { waitUntil: 'load' });
    await p.evaluate(() => { const w=document.createTreeWalker(document.querySelector('.txt'),NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()) n.nodeValue=n.nodeValue.replace(/'/g,'\u2019'); return document.fonts.ready; });
    await p.screenshot({ path: path.join(OUT, `slide-${i + 1}.png`) });
  }
  await b.close();
})();
