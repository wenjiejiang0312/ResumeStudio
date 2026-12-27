// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
// Build with node build.cjs --pages, then run with Playwright and Chrome.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const pathOf=name=>path.join(__dirname,'..',name);
const input=process.env.STUDIO_URL||pathToFileURL(pathOf('docs/index.html')).href;
const folder=process.env.PREVIEW_DIR;
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
 try{
  const errors=[];
  const p=await browser.newPage({viewport:{width:1440,height:970},acceptDownloads:true});
  p.setDefaultTimeout(4500);p.on('pageerror',err=>errors.push(String(err)));
  const click=s=>p.locator(s).first().click();
  const shot=async name=>{if(folder){await p.waitForTimeout(240);await p.screenshot({path:path.join(folder,name+'.png')})}};
  const overflow=async width=>{
   await p.setViewportSize({width,height:width<821?815:890});
   await p.waitForTimeout(120);
   const size=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
   assert.ok(size[0]<=size[1],JSON.stringify(size));
  };
  await p.goto(input);await shot('website');
  for(const width of [320,390,768,1080,1440]){await overflow(width);if(width===390)await shot('website-mobile')}
  assert.ok(await p.evaluate(()=>Array.from(document.images).filter(i=>i.id!=='large').every(i=>i.naturalWidth)));
  await click('.sample');await p.keyboard.press('ArrowRight');await click('#next');
  assert.match(await p.locator('#useTemplate').getAttribute('href'),/template=duo/);
  await click('#useTemplate');await p.waitForSelector('#pages .duo-layout');
  await click('#help');
  assert.match(await p.locator('#modal').innerText(),/© 2026 wenjiejiang0312/);
  await p.keyboard.press('Escape');
  assert.doesNotMatch(await p.locator('#pages').innerText(),/© 2026 wenjiejiang0312/);
  const print=await p.pdf({preferCSSPageSize:true,printBackground:true});
  assert.equal(print.toString('latin1').match(/\/Type\s*\/Page\b/g).length,await p.locator('#pages .sheet').count());
  const field=k=>'#fields [data-path="'+k+'"]';
  const snap=()=>p.evaluate(()=>JSON.parse(JSON.stringify(state)));
  const initial=await snap();
  assert.equal(initial.cn.style.template,'duo');
  const getDownload=async action=>{
    await click('#more');const wait=p.waitForEvent('download');await click('dialog [data-action="'+action+'"]');
    return fs.readFileSync(await (await wait).path(),'utf8');
  };
  const upload=async (name,content)=>{
    await click('#import');await p.setInputFiles('#file',{name,mimeType:'text/plain',buffer:Buffer.from(content)});
  };
  for(const id of ['breeze','classic','duo','timeline','margin','folio']){
   await click('.card[data-template="'+id+'"]');
   assert.equal(await p.locator('#pages>.sheet').first().getAttribute('data-template'),id);
   assert.equal(await p.locator('#count').textContent(),'1 页');
   assert.equal(await p.locator('#pdf').isDisabled(),false);
  }
  await click('#pages [data-section="projects"][data-row="1"] h3');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.path),'projects.1.0');
  await p.fill(field('projects.1.0'),'Novel reader');await click('#undo');
  assert.deepEqual((await snap()).cn.projects,initial.cn.projects);await click('#redo');
  assert.equal((await snap()).cn.projects[1][0],'Novel reader');
  await click('#group-projects [data-act=delete]');await p.keyboard.press('Escape');
  assert.equal((await snap()).cn.projects.length,3);
  await click('#group-projects [data-act=delete]');await click('#confirm');
  await p.waitForFunction(()=>data().projects.length===2);await click('#undo');
  await click('[data-act=create]');await p.fill('#group-custom1 input[type=text]','在校经历');
  await p.fill('#group-custom1 textarea','校园志愿服务');await click('#group-custom1 [data-act=earlier]');
  assert.equal((await snap()).cn.sections.at(-2).title,'在校经历');
  await click('[data-tab=info]');await p.fill(field('info.phone'),'13900000000');
  await click(field('style.private'));await click('[data-tab=style]');await click(field('style.awardDates'));
  assert.equal(await p.locator('#pages .prize time').count(),0);
  const backup=await getDownload('backup'),md=await getDownload('md');
  assert.match(backup,/13900000000/);assert.doesNotMatch(md,/13900000000/);
  assert.match(md,/校园志愿服务/);assert.match(md,/Novel reader/);
  await click('#import');await click('dialog [data-action=paste]');
  await p.fill('#pasteText','# Alice\n\n## Projects\n\n### Test\n\n- <script>throw Error()</script>\n- Data');
  await click('#readText');await click('#confirm');await p.waitForFunction(()=>data().info.name==='Alice');
  assert.equal(await p.locator('#pages script').count(),0);assert.deepEqual((await snap()).en,initial.en);
  await upload('resume.md',md);await click('#confirm');await p.waitForFunction(()=>data().info.name!=='Alice');
  assert.equal((await snap()).cn.projects[1][0],'Novel reader');
  await upload('resume.json',backup);await click('#confirm');await p.waitForFunction(()=>data().info.phone.length>0);
  assert.deepEqual(await snap(),JSON.parse(backup));await p.selectOption('#language','en');await p.reload();
  await p.waitForSelector('#pages .sheet.en');await click('dialog [data-dismiss]');
  assert.deepEqual(await snap(),JSON.parse(backup));
  await upload('broken.json','invalid');await p.waitForSelector('#modal[open]');await p.keyboard.press('Escape');
  assert.deepEqual(await snap(),JSON.parse(backup));
  for(const width of [320,375,390,600,768,821,950,1024,1366]){
   await overflow(width);
   if(width<821){await click('#mobile');await overflow(width);await click('#mobile')}
  }
  assert.deepEqual(errors,[]);
  console.log('Template switching, website, responsive layout, navigation, undo/redo, Markdown, privacy, JSON, local drafts and dialogs passed.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
