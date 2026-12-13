// usage: node render.js jobs.json   — each job {page, hash?, w, h, out, pdf?, transparent?}
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{const jobs=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch();
for(const j of jobs){const p=await b.newPage({viewport:{width:j.w,height:j.h},deviceScaleFactor:1});
 await p.goto('file://'+path.resolve(__dirname,'templates',j.page)+(j.hash?'#'+j.hash:''));
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
 if(j.pdf){await p.pdf({path:j.pdf,width:j.w+'px',height:j.h+'px',printBackground:true,pageRanges:'1'})}
 if(j.out){await p.screenshot({path:j.out,omitBackground:!!j.transparent})}
 console.log('ok',j.out||j.pdf);await p.close()}
await b.close()})();
