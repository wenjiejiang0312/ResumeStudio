'use strict';
const $=sel=>document.querySelector(sel);
const native=window.chrome?.webview;
document.querySelector('#pages').addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
const storage='resume-studio.public.v1';
const schema={
  education:['教育背景','Education','学校','专业与学历','就读时间'],
  skills:['技术技能','Technical Skills','技能类别','技能列表'],
  awards:['竞赛获奖','Competition Awards','年份','赛事名称','奖项'],
  credentials:['证书与培训','Certifications & Training','类别','说明'],
  projects:['项目经历','Projects','项目名称','时间','项目要点（每行一条）']
};
const fields={name:'姓名',role:'方向 / 职位',phone:'手机号',email:'邮箱',github:'GitHub 地址',web:'个人主页',summary:'个人简介'};
const defaults={size:10.5,gap:.7,accent:'#202328',private:false};
const fresh=()=>Object.fromEntries(['cn','en'].map(k=>[k,{...structuredClone(profiles[k]),style:{...defaults}}]));
let lang='cn', state=fresh(), tab='info',openKey='education', zoom=0,invalid=false,timer;
function data(){return state[lang]}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function notify(s){clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').hidden=true,3500)}
function parse(raw){
 const obj=JSON.parse(raw),out=fresh();
 for(const k of ['cn','en']){
   const d=obj[k];
   for(const f of Object.keys(fields)){
     if(typeof d.info[f]!=='string')throw Error();out[k].info[f]=d.info[f];
   }
   for(const [f,s] of Object.entries(schema)){
     if(!Array.isArray(d[f])||d[f].length>500||!d[f].every(row=>Array.isArray(row)&&row.length===s.length-2&&row.every(x=>typeof x==='string')))throw Error();
     out[k][f]=d[f];
   }
   if([9,9.5,10,10.5,11,11.5,12].includes(d.style.size))out[k].style.size=d.style.size;
   if([.5,.7,.85,1,1.25].includes(d.style.gap))out[k].style.gap=d.style.gap;
   if(/^#[a-f0-9]{6}$/i.test(d.style.accent))out[k].style.accent=d.style.accent;
   out[k].style.private=!!d.style.private;
 }
 return out;
}
function save(){
 try {localStorage.setItem(storage,JSON.stringify(state));localStorage.setItem(storage+'.lang',lang);$('#status').textContent='✓ 已保存到本机'}
 catch{$('#status').textContent='本地存储不可用，请备份草稿'}
}
function field(key,label,val,multi,wide){
 const value=safe(val);
 return '<label class="field '+(wide?'wide':'')+'">'+label+(multi?'<textarea data-path="'+key+'" rows="5">'+value+'</textarea>':'<input type="text" data-path="'+key+'" value="'+value+'">')+'</label>';
}
function group(k){
 const s=schema[k],rows=data()[k];
 return '<details id="group-'+k+'" '+(k===openKey?'open':'')+'><summary>'+s[0]+'<span>'+rows.length+' 项</span></summary>'+rows.map((row,i)=>{
 const head='<div class="cellHead"><b>'+String(i+1).padStart(2,'0')+'　'+safe(row[k==='awards'?2:0])+'</b><button class="right" data-act="up" '+(i?'':'disabled')+'>上移</button><button data-act="down" '+(i===rows.length-1?'disabled':'')+'>下移</button><button data-act="delete">删除</button></div>';
 return '<div class="entry" data-i="'+i+'">'+head+'<div class="fields">'+row.map((v,j)=>field([k,i,j].join('.'),s[2+j],v,(k==='projects'&&j===2)||(k==='credentials'&&j===1),true)).join('')+'</div></div>'
 }).join('')+'<button class="add" data-act="add">＋ 添加'+s[0]+'</button></details>';
}
function select(label,key,options){
 return '<label class="field">'+label+'<select data-path="style.'+key+'">'+options.map(([val,text])=>'<option value="'+val+'" '+(data().style[key]===val?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
}
function form(){
 const d=data();let html='';
 $('.tabs').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 $('#language').value=lang;
 if(tab==='info'){
  html='<h2>基本资料</h2><div class="fields">'+Object.entries(fields).map(([f,label])=>field('info.'+f,label,d.info[f],f==='summary',['summary','web','github'].includes(f))).join('')+
   '<label class="toggle wide"><input type="checkbox" data-path="style.private" '+(d.style.private?'checked':'')+'>隐藏手机号（公开版）</label></div><p class="hint">留空的联系方式不会显示。中英文简历独立编辑，草稿仅保存在本机。</p><button class="outline" id="gotoContent">编辑教育、技能、奖项与项目 →</button>';
 }else if(tab==='content')html=Object.keys(schema).map(group).join('');
 else html='<h2>页面排版</h2><div class="options">'+select('正文字号','size',[9,9.5,10,10.5,11,11.5,12].map(n=>[n,n+' 磅']))+select('章节间距','gap',[[.5,'紧凑'],[.7,'较紧凑'],[.85,'标准'],[1,'宽松'],[1.25,'加宽']])+select('标题与分隔线','accent',[['#202328','经典黑'],['#203d66','海军蓝'],['#14665d','松石绿'],['#a23e16','暖橘色']])+'<button class="outline" id="one">自动适配一页</button><p class="hint">只调整字号和间距，保留所有内容。过长的简历会自动分页。</p></div>';
 $('#fields').innerHTML=html;
}
function fit(){
 const w=$('#canvas').clientWidth-32;
 const ratio=zoom||Math.min(1.12,Math.max(.25,w/$('#pages').offsetWidth));
 $('#pages').style.transform='scale('+ratio+')';$('#scale').textContent=Math.round(100*ratio)+'%';
 $('#sizer').style.width=$('#pages').offsetWidth*ratio+'px';$('#sizer').style.height=$('#pages').offsetHeight*ratio+'px';
 $('#sizer').style.overflow='clip';
}
function render(){
 const d=data(),info=d.info,cn=lang==='cn',pages=$('#pages');
 pages.innerHTML='';invalid=false;
 pages.style.setProperty('--size',d.style.size+'pt');pages.style.setProperty('--accent',d.style.accent);pages.style.setProperty('--gap',d.style.gap+'em');
 const title=cn?'个人简历':'CV';document.title=(info.name||'Resume')+' - '+title;
 let page,limit;
 function start(){
  page=document.createElement('div');page.className='sheet '+lang;pages.appendChild(page);
  if(pages.children.length>1)page.innerHTML='<div class="continued">'+safe(info.name)+'　·　'+title+'　/　'+pages.children.length+'</div>';
  limit=page.clientHeight-parseFloat(getComputedStyle(page).paddingBottom);
 }
 start();
 function put(html){
  const block=document.createElement('div');block.className='block';block.innerHTML=html;page.appendChild(block);
  const exceeds=()=>block.offsetTop+block.offsetHeight>limit+1;
  if(exceeds()&&page.querySelectorAll('.block').length>1){block.remove();start();page.appendChild(block)}
  if(exceeds()||page.scrollWidth>page.clientWidth+1)invalid=true;
 }
 let links=[];
 function link(text,url){if(text.trim())links.push('<a href="'+safe(url)+'">'+safe(text.trim())+'</a>')}
 if(!d.style.private)link(info.phone,'tel:'+info.phone.replace(/[^+0-9]/g,''));
 link(info.email,'mailto:'+info.email);
 for(const f of ['github','web'])if(info[f].trim()){
   const url='https://'+info[f].trim().replace(/^https?:\/\//i,'');
   links.push('<a href="'+safe(url)+'">'+safe(f==='web'?(cn?'个人主页':'Website'):info[f].replace(/^https?:\/\//i,''))+'</a>');
 }
 put('<div class="identity"><h1>'+safe(info.name)+'</h1><b>'+safe(info.role)+'</b></div>'+(links.length?'<div class="contacts">'+links.join('')+'</div>':''));
 if(info.summary.trim())put('<h2>'+(cn?'个人简介':'Profile')+'</h2><p>'+safe(info.summary)+'</p>');
 for(const [k,s] of Object.entries(schema)){
  let heading='<h2>'+s[cn?0:1]+'</h2>';
  for(const row of d[k].filter(r=>r.some(t=>t.trim()))){
   const [a,b,c]=row.map(safe);
   if(k==='projects'){
    const bullets=c.split('\n').filter(t=>t.trim()).map(t=>'<p class="bullet">'+t+'</p>');
    put(heading+'<div class="pt"><h3>'+a+'</h3><time>'+b+'</time></div>'+(bullets.shift()||''));
    bullets.forEach(put);
   }else if(k==='awards')put(heading+'<div class="prize"><time>'+a+'</time><span>'+b+'</span><strong>'+c+'</strong></div>');
   else if(k==='education')put(heading+'<div class="degree"><b>'+a+'</b><span>'+b+'</span><time>'+c+'</time></div>');
   else put(heading+'<div class="line"><b>'+a+'</b><span>'+b+'</span></div>');
   heading='';
  }
 }
 if(page.lastElementChild.offsetTop+page.lastElementChild.offsetHeight+18<limit+5)page.insertAdjacentHTML('beforeend','<div class="tail"></div>');
 $('#count').textContent=invalid?'单项过长，请拆分或缩小字号':pages.children.length+' 页';
 $('#pdf').disabled=invalid;fit();
 return pages.children.length;
}
function update(){save();render()}
function changeTab(key){tab=key;form();$('#fields').scrollTop=0}
$('.tabs').onclick=e=>{if(e.target.dataset.tab)changeTab(e.target.dataset.tab)};
$('#fields').oninput=e=>{
 const el=e.target;if(!el.dataset.path)return;
 const keys=el.dataset.path.split('.'), key=keys.pop(),obj=keys.reduce((x,k)=>x[k],data());
 obj[key]=el.type==='checkbox'?el.checked:typeof obj[key]==='number'?Number(el.value):el.value;
 update();
 const entry=el.closest('.entry');
 if(entry)entry.querySelector('b').textContent=String(+entry.dataset.i+1).padStart(2,'0')+'　'+obj[keys[0]==='awards'?2:0];
};
$('#fields').onclick=e=>{
 const a=e.target.dataset.act;
 if(e.target.id==='gotoContent')return changeTab('content');
 if(e.target.id==='one'){
  const d=data(),previous={...d.style};let ok=false;
  outer:for(const size of [11.5,11,10.5,10,9.5,9])for(const gap of [1,.85,.7,.5]){
   Object.assign(d.style,{size,gap});if(render()===1&&!invalid){ok=true;break outer}
  }
  if(!ok)d.style=previous;
  notify(ok?'已适配一页':'内容较多，已保留原排版并自动分页');form();update();return;
 }
 if(!a)return;
 const details=e.target.closest('details'),key=details.id.slice(6),rows=data()[key],i=Number(e.target.closest('.entry')?.dataset.i);
 if(a==='add')rows.push(Array(schema[key].length-2).fill(''));
 else if(a==='delete'){if(!confirm('确定删除这条记录？'))return;rows.splice(i,1)}
 else{const j=i+(a==='up'?-1:1);[rows[i],rows[j]]=[rows[j],rows[i]]}
 openKey=key;const y=$('#fields').scrollTop;details.outerHTML=group(key);$('#fields').scrollTop=y;
 if(a==='add')$('#group-'+key+' .entry:last-of-type input').focus();
 update()
};
$('#language').onchange=e=>{lang=e.target.value;form();update();$('#canvas').scrollTop=0};
$('#reset').onclick=()=>{if(confirm('将当前语言的简历恢复为虚构的示例版本？已编辑的内容将被替换。')){state[lang]=fresh()[lang];form();update()}};
$('#backup').onclick=()=>{
 const a=document.createElement('a');a.download='简历草稿-'+new Date().toISOString().slice(0,10)+'.json';
 if(native){native.postMessage('backup:'+JSON.stringify(state));return}document.body.appendChild(a);a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('#import').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 try{const file=e.target.files[0];if(!file)return;if(file.size>2000000)throw Error();const draft=parse(await file.text());
 if(confirm('导入将替换当前的中英文草稿，确定继续？')){state=draft;form();update();notify('已导入草稿')}}
 catch{notify('文件格式不正确，请选择本工作台备份的 JSON 文件')}finally{e.target.value=''}
};
for(const [id,step]of [['plus',.1],['minus',-.1],['fit',0]])$('#'+id).onclick=()=>{zoom=step?Math.max(.25,Math.min(2,parseInt($('#scale').textContent)/100+step)):0;fit()};
$('#mobile').onclick=e=>{e.target.textContent=document.body.classList.toggle('preview')?'编辑':'预览';fit()};
window.addEventListener('resize',fit);
$('#blank').onclick=()=>{
 if(!confirm('清空当前语言的所有简历内容？另一种语言不受影响。'))return;
 for(const key of Object.keys(fields)) data().info[key]='';
 for(const key of Object.keys(schema)) data()[key]=[];
 changeTab('info');update();
};
$('#pdf').onclick=async()=>{
 if(invalid)return;
 if(native){$('#pdf').disabled=true;native.postMessage('pdf')}
 else {window.print()}
};
if(native)native.addEventListener('message',e=>{$('#pdf').disabled=invalid;if(e.data)notify(e.data)});
try{
 const raw=localStorage.getItem(storage);if(raw)state=parse(raw);
 if(localStorage.getItem(storage+'.lang')==='en')lang='en';
 $('#status').textContent=raw?'✓ 已载入本机草稿':'示例数据 · 仅在本机保存';
}catch{notify('未能读取草稿，可使用备份恢复')}
form();render();
