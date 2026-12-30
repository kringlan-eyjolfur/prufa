const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,chromiumSandbox:true});
 try{
 for(const width of [320,1440]){
 const p=await b.newPage({viewport:{width,height:840},timezoneId:'Asia/Tokyo'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{errors.push('network');return r.abort()});
 await p.clock.install({time:new Date('2026-05-09T23:59:57Z')});
 await p.setContent(require('fs').readFileSync(process.argv[2]||'index.html','utf8'));
 const txt=id=>p.locator('#'+id).innerText();
 assert.equal(await p.locator('h1').innerText(),'Kringlan – prufusíða');
 assert.match(await p.locator('body').innerText(),/v0\.1\.0/);
 assert.match(await txt('clock'),/^23:59:/);
 assert.match(await txt('date'),/9\. maí 2026/i);
 await p.clock.fastForward(4000);
 assert.match(await txt('clock'),/^00:00:/);
 assert.match(await txt('date'),/10\. maí 2026/i);
 const bg=()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor);
 const color=await bg();
 await p.click('#theme'); assert.notEqual(await bg(),color);
 await p.keyboard.press('Space'); assert.equal(await bg(),color);
 await p.click('#test');assert.match(await txt('result'),/stóðst/i);
 await p.evaluate(()=>{document.querySelector('#clock').textContent='bad';document.querySelector('#test').click()});
 assert.match(await txt('result'),/mistókst/i);
 await p.clock.fastForward(2000); await p.focus('#test');await p.keyboard.press('Enter');
 assert.match(await txt('result'),/stóðst/i);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
 console.log(width,'PASS');await p.close()
 }
 }finally{await b.close()}
})()

