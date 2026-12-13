// Icon glyphs on a 100-unit grid. g = grey strokes, r = the one red detail.
function gear(){let p='';const n=8;for(let i=0;i<n*2;i++){const a=i*Math.PI/n,a2=(i+1)*Math.PI/n,R=i%2?24:30;
 p+=(i?'L':'M')+(50+R*Math.cos(a-0.12)).toFixed(2)+' '+(50+R*Math.sin(a-0.12)).toFixed(2)+'L'+(50+R*Math.cos(a2-0.2)).toFixed(2)+' '+(50+R*Math.sin(a2-0.2)).toFixed(2)}
 return `<path d="${p}Z"/><circle cx="50" cy="50" r="9"/>`}
const ICONS=[
 ['phone','Phone',`<path d="M33 27h9l5 12-6 4c3 7 8 12 15 15l4-6 12 5v9c0 3-2 5-5 5C44 71 29 56 29 32c0-3 2-5 4-5z"/>`,`<circle cx="66" cy="31" r="4"/>`],
 ['messages','Messages',`<path d="M26 32c0-4 3-7 7-7h34c4 0 7 3 7 7v24c0 4-3 7-7 7H44l-12 10v-10c-4 0-6-3-6-7z"/><circle cx="38" cy="44" r="1.2"/><circle cx="50" cy="44" r="1.2"/>`,`<circle cx="62" cy="44" r="3.5"/>`],
 ['camera','Camera',`<path d="M24 37c0-3 2-5 5-5h9l4-6h16l4 6h9c3 0 5 2 5 5v26c0 3-2 5-5 5H29c-3 0-5-2-5-5z"/><circle cx="50" cy="50" r="11"/>`,`<circle cx="50" cy="50" r="3.5"/>`],
 ['photos','Photos',`<rect x="24" y="28" width="52" height="44" rx="3"/><path d="M24 64l15-15 11 11 8-8 18 16"/>`,`<circle cx="61" cy="40" r="5"/>`],
 ['music','Music',`<path d="M42 64V30l30-6v34"/><circle cx="35" cy="64" r="7"/>`,`<circle cx="65" cy="58" r="7"/>`],
 ['mail','Mail',`<rect x="24" y="31" width="52" height="38" rx="3"/><path d="M25 33l25 19 25-19"/>`,`<circle cx="50" cy="52" r="3.5"/>`],
 ['maps','Maps',`<path d="M50 76S30 56 30 42a20 20 0 0 1 40 0c0 14-20 34-20 34z"/>`,`<circle cx="50" cy="42" r="6"/>`],
 ['calendar','Calendar',`<rect x="25" y="29" width="50" height="45" rx="3"/><path d="M25 41h50M37 23v11M63 23v11"/><path d="M35 52h0M45 52h0M55 52h0M65 52h0M35 63h0M45 63h0"/>`,`<rect x="52" y="59" width="7" height="7"/>`],
 ['clock','Clock',`<circle cx="50" cy="50" r="25"/><path d="M50 35v15l10 7"/>`,`<circle cx="50" cy="50" r="3.5"/>`],
 ['settings','Settings',gear(),`<circle cx="50" cy="50" r="3.5"/>`],
 ['notes','Notes',`<rect x="29" y="24" width="42" height="52" rx="3"/><path d="M45 37h18M45 47h18M45 57h12"/>`,`<path d="M38 26v48"/>`],
 ['weather','Weather',`<path d="M36 70h28a11 11 0 0 0 0-22 15 15 0 0 0-28 4 9 9 0 0 0 0 18z"/>`,`<path d="M62 30a9 9 0 0 1 12 11"/>`],
 ['browser','Browser',`<circle cx="50" cy="50" r="25"/><path d="M50 50l-7 12"/>`,`<path d="M50 50l9-15"/>`],
 ['wallet','Wallet',`<rect x="24" y="32" width="52" height="36" rx="3"/><path d="M24 42h52"/>`,`<rect x="32" y="53" width="9" height="6"/>`],
 ['training','Training',`<path d="M33 50h34M27 40v20M73 40v20M21 45v10M79 45v10"/>`,`<path d="M47 50h6"/>`],
 ['timer','Timer',`<circle cx="50" cy="54" r="22"/><path d="M44 24h12M50 24v8M68 34l4-4"/>`,`<path d="M50 54l9-10"/>`],
];
function tile(ic,size){return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="t" cx="50%" cy="0%" r="110%"><stop offset="0" stop-color="#1d1d1d"/><stop offset="1" stop-color="#0e0e0e"/></radialGradient></defs>
<rect width="100" height="100" fill="url(#t)"/>
<g fill="none" stroke="#D0D0D0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ic[2]}</g>
<g fill="none" stroke="#A71920" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="r">${ic[3]}</g></svg>`}
