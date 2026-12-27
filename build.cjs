// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'src',name),'utf8');
function build(profiles, personal=false, draftKey='resume-studio.public.v1') {
  const assets = {
    STYLE:read('editor.css')+'\n'+read('templates.css'),
    ICON:'data:image/svg+xml;base64,'+Buffer.from(read('app.svg')).toString('base64'),
    FAVICON:'data:image/svg+xml;base64,'+Buffer.from(read('app-small.svg')).toString('base64'),
    DATA:'const personal='+personal+', draftKey='+JSON.stringify(draftKey).replaceAll('<','\\u003c')+', profiles='+JSON.stringify(profiles).replaceAll('<','\\u003c')+';',
    EDITOR:['icons','markdown','templates','editor'].map(n=>read(n+'.js')).join('\n;\n')
  };
  return read('editor.html').replace(/\/\*([A-Z]+)\*\//g, (_,key)=>assets[key]);
}
module.exports=build;
if(require.main===module){
  const html=build(JSON.parse(read('sample.json')));
  const out=path.join(__dirname,'dist');
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'ResumeStudio.html'),html);
  if(process.argv.includes('--pages'))fs.writeFileSync(path.join(__dirname,'docs','app.html'),html);
}
