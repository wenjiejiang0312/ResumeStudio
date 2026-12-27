// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
// Run with Node.js and Playwright on a machine with Chrome or Chromium.
// Set PREVIEW_DIR to keep the A4 screenshots and PDFs for visual inspection.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(path.join(__dirname, '../src', name),'utf8');
const output = process.env.PREVIEW_DIR;
if (output) fs.mkdirSync(output,{recursive:true});

async function run() {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:880,height:1200}});
    await page.setContent(`<!doctype html><meta charset="utf-8">
      <style>*{box-sizing:border-box}body{margin:0}#pages{width:210mm}#pdf,#count{display:none}
      ${read('templates.css')}</style>
      <div id="pages"></div><button id="pdf"></button><span id="count"></span>`);
    await page.addScriptTag({content:read('templates.js')});
    await page.addScriptTag({content:`
      const $=selector=>document.querySelector(selector), fit=()=>{};
      const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
      const sectionTitle=s=>s.title,rowsOf=s=>s.rows||model[s.kind],data=()=>model;
      let model,lang,invalid;
      function prepare(sample,id,language){
        lang=language;
        model=sample[lang];
        model.style={size:10.5,gap:.7,template:id,accent:resumeTemplates.find(t=>t.id===id).accent,awardDates:true};
        const labels={summary:['个人简介','Profile'],education:['教育背景','Education'],skills:['技术技能','Technical Skills'],
          awards:['竞赛获奖','Competition Awards'],credentials:['证书与培训','Certifications & Training'],projects:['项目经历','Projects']};
        model.sections=Object.entries(labels).map(([key,title])=>({kind:key,id:key,title:title[lang==='cn'?0:1],show:true}));
        return render();
      }
      function measure(){
        return {
          invalid,
          sheets:document.querySelectorAll('.sheet').length,
          blank:[...document.querySelectorAll('.sheet')].some(sheet=>!sheet.querySelector('.block')),
          bounds:[...document.querySelectorAll('.paper-flow')].map(c=>[c.scrollWidth-c.clientWidth,c.scrollHeight-c.clientHeight]),
          headers:[...document.querySelectorAll('.sheet h2')].map(el=>el.textContent),
          rows:[...document.querySelectorAll('[data-section="projects"] h3')].length
        };
      }
    `});
    const sample=JSON.parse(read('sample.json'));
    const ids=await page.evaluate(()=>resumeTemplates.map(t=>t.id));
    assert.equal(ids.length,6);
    for(const id of ids) for(const lang of ['cn','en']){
      const label = id+'-'+lang;
      const pages=await page.evaluate(args=>prepare(...args),[sample,id,lang]);
      const regular=await page.evaluate(()=>measure());
      console.log(label,regular.sheets,'pages',regular.invalid?'INVALID':'',regular.bounds);
      if(output){
        await page.locator('.sheet').first().screenshot({path:path.join(output,label+'.png')});
      }
      assert.equal(regular.invalid,false,label);
      assert.equal(regular.headers.length,6);
      assert.equal(regular.rows,3);
      assert.equal(regular.blank,false);
      const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
      assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length,pages,'PDF page count · '+label);
      if(output) fs.writeFileSync(path.join(output,label+'.pdf'),pdf);
      const long = await page.evaluate(()=>{
        model.info.phone='15500000000';
        model.info.github='github.com/my-account';
        model.style.private=true;
        model.style.awardDates=false;
        model.info.summary='<img src=x onerror="alert(1)">';
        model.skills=Array.from({length:12},()=>model.skills).flat();
        model.projects=Array.from({length:10},()=>model.projects).flat();
        model.sections.push({id:'custom1',kind:'text',title:'Review',show:true,rows:[['▣练习阅读 '.repeat(700)]]});
        render();
        const result=measure();
        result.leaked=!!document.querySelector('.sheet img,.sheet .prize time,.sheet [href^="tel:"]');
        result.symbols=document.querySelector('#pages').textContent.split('▣').length-1;
        return result;
      });
      assert.ok(long.sheets>1,label);
      assert.equal(long.rows,30,label);
      assert.equal(long.symbols,700,label);
      assert.equal(long.leaked,false,label);
      assert.equal(long.blank,false,label);
      assert.equal(long.invalid,false,label+' '+JSON.stringify(long));
      assert.equal(long.headers.length,7,label);
      const longPdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
      assert.equal(longPdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length,long.sheets,'long PDF page count · '+label);
      // Exercise all editor presets, including narrow columns and headers that wrap.
      const failures = await page.evaluate(args=>{
        prepare(...args);
        model.info.email='user@long-subdomain.example.com';
        model.info.github='github.com/frontend-portfolio-and-design';
        model.info.phone='15500000000';
        model.projects=Array.from({length:3},()=>model.projects).flat();
        model.awards.push(['2020.02 – 2026.03','Visual Studio Testing Competition','First-class advanced award']);
        model.sections.unshift({kind:'experience',id:'custom1',title:'Experience',rows:[['Product designer','2026.04 – now','Visual design\nUX design']],show:true});
        const errors=[];
        for(const size of [9,9.5,10,10.5,11,11.5,12]) for(const gap of [.5,.7,.85,1,1.25]){
          Object.assign(model.style,{size,gap});
          render();
          const result=measure();
          if(result.invalid||result.blank||result.rows!==9||result.headers.length!==7) errors.push({size,gap,...result});
        }
        return errors;
      },[sample,id,lang]);
      assert.deepEqual(failures,[],label+' preset matrix');
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
