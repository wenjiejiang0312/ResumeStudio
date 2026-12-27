// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
'use strict';
const $=sel=>document.querySelector(sel);
const native=window.chrome?.webview;
document.querySelector('#pages').addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
const demo=!personal;
const storage=typeof draftKey==='string'?draftKey:'resume-studio.public.v1';
const schema={
  education:['教育背景','Education','学校','专业与学历','就读时间'],
  skills:['技术技能','Technical Skills','技能类别','技能列表'],
  awards:['竞赛获奖','Competition Awards','获奖时间（选填）','赛事名称','奖项'],
  credentials:['证书与培训','Certifications & Training','类别','说明'],
  projects:['项目经历','Projects','项目名称','时间','项目要点（每行一条）']
};
const fields={name:'姓名',role:'方向 / 职位',phone:'手机号',email:'邮箱',github:'GitHub 地址',web:'个人主页',summary:'个人简介'};
const defaults={template:'classic',size:10.5,gap:.7,accent:'#202328',private:false,awardDates:true};
const sectionTypes={
  summary:['个人简介','Profile'],
  ...schema,
  text:['自定义段落','Custom Section','正文（可换行）'],
  list:['自定义列表','Highlights','要点（每行一条）'],
  experience:['自定义经历','Experience','名称 / 职位','时间（选填）','要点（每行一条）']
};
const builtins=['summary',...Object.keys(schema)];
const customKinds=['text','list','experience'];
function makeSections(k){
 return builtins.map(id=>({id,kind:id,title:sectionTypes[id][k==='cn'?0:1],show:true}));
}
function loadSections(list){
 if(!Array.isArray(list)||list.length>106)throw Error();
 const seen=new Set();
 const sections=list.map(s=>{
  const {id,kind,title,show}=s;
  if(typeof id!=='string'||seen.has(id)||typeof title!=='string'||typeof show!=='boolean')throw Error();
  seen.add(id);
  if(builtins.includes(id)){
   if(kind!==id)throw Error();
   return {id,kind,title,show};
  }
  if(!/^custom[0-9]+$/.test(id)||!customKinds.includes(kind))throw Error();
  const rows=s.rows;
  if(!Array.isArray(rows)||rows.length>500||!rows.every(row=>Array.isArray(row)&&row.length===sectionTypes[kind].length-2&&row.every(v=>typeof v==='string')))throw Error();
  return {id,kind,title,show,rows};
 });
 if(!builtins.every(id=>seen.has(id)))throw Error();
 return sections;
}
function sectionTitle(s){return s.title.trim()||sectionTypes[s.kind][lang==='cn'?0:1]}
function rowsOf(s){return s.rows||data()[s.kind]}
function toggle(path,label,value){
 return '<label class="toggle"><input type="checkbox" data-path="'+path+'" '+(value?'checked':'')+'>'+label+'</label>';
}
function rowName(s,row){
 const label=s.kind==='awards'?(row[1]||row[2]):row[0];
 return label.split('\n')[0].slice(0,60);
}
function sectionMeta(s){
 if(!s.show)return '已隐藏';
 if(s.kind==='summary')return data().info.summary.trim()?'已显示':'待填写';
 return rowsOf(s).length+' 项';
}
function group(s,index){
 const d=data(), type=s.kind,base='sections.'+index, labels=sectionTypes[type];
 const custom=!!s.rows,rows=type==='summary'?[]:rowsOf(s);
 const name=safe(sectionTitle(s));
 let html='<details id="group-'+s.id+'" data-index="'+index+'" '+(s.id===openKey?'open':'')+'><summary draggable="true">'+icon('grip')+'<span class="group-name">'+name+'</span><span class="meta">'+sectionMeta(s)+'</span>'+icon('down')+'</summary>';
 html+='<div class="sectionTools"><div class="row">'+toggle(base+'.show','显示板块',s.show)+
 '<button class="right" data-act="earlier" '+(index?'':'disabled')+' title="上移板块" aria-label="上移板块">'+icon('up')+'</button><button data-act="later" '+(index===d.sections.length-1?'disabled':'')+' title="下移板块" aria-label="下移板块">'+icon('down')+'</button></div>'+
 field(base+'.title','板块标题',s.title,false,true);
 if(type==='summary')html+=field('info.summary','简介正文',d.info.summary,true,true);
 if(type==='awards')html+=toggle('style.awardDates','显示获奖时间',d.style.awardDates)+'<small>时间留空时，赛事名称自动顶格。关闭显示会保留已填时间。</small>';
 html+='</div>';
 rows.forEach((row,i)=>{
  const head='<div class="cellHead"><b>'+String(i+1).padStart(2,'0')+'　'+safe(rowName(s,row))+'</b><button class="right" data-act="up" '+(i?'':'disabled')+' title="上移" aria-label="上移">'+icon('up')+'</button><button data-act="down" '+(i===rows.length-1?'disabled':'')+' title="下移" aria-label="下移">'+icon('down')+'</button><button data-act="delete" title="删除" aria-label="删除">'+icon('bin')+'</button></div>';
  html+='<div class="entry" data-i="'+i+'">'+head+'<div class="fields">'+row.map((v,j)=>{
   const multi=(['projects','experience'].includes(type)&&j===2)||(type==='credentials'&&j===1)||['text','list'].includes(type);
   return field([custom?base+'.rows':type,i,j].join('.'),labels[j+2],v,multi,true);
  }).join('')+'</div></div>';
 });
 if(type!=='summary')html+='<button class="add" data-act="add">＋ 添加'+(custom?'条目':labels[0])+'</button>';
 if(custom)html+='<button class="removeSection danger" data-act="removeSection">删除板块</button>';
 return html+'</details>';
}
const fresh=()=>Object.fromEntries(['cn','en'].map(k=>[k,{...structuredClone(profiles[k]),style:{...defaults,...(demo?{template:'breeze',accent:'#2867ba'}:{}),...profiles[k].style},sections:structuredClone(profiles[k].sections||makeSections(k))}]));
let lang='cn', state=fresh(), tab='templates',openKey='', zoom=0,invalid=false,timer;
function data(){return state[lang]}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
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
   out[k].style.template=resumeTemplates.some(t=>t.id===d.style.template)?d.style.template:'classic';
   if([9,9.5,10,10.5,11,11.5,12].includes(d.style.size))out[k].style.size=d.style.size;
   if([.5,.7,.85,1,1.25].includes(d.style.gap))out[k].style.gap=d.style.gap;
   if(/^#[a-f0-9]{6}$/i.test(d.style.accent))out[k].style.accent=d.style.accent;
   out[k].sections=d.sections===undefined?makeSections(k):loadSections(d.sections);
   out[k].style.awardDates=d.style.awardDates!==false;
   out[k].style.private=!!d.style.private;
 }
 return out;
}
function field(key,label,val,multi,wide){
 const value=safe(val);
 return '<label class="field '+(wide?'wide':'')+'">'+label+(multi?'<textarea data-path="'+key+'" rows="5">'+value+'</textarea>':'<input type="text" data-path="'+key+'" value="'+value+'">')+'</label>';
}
function select(label,key,options){
 return '<label class="field">'+label+'<select data-path="style.'+key+'">'+options.map(([val,text])=>'<option value="'+val+'" '+(data().style[key]===val?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
}


const modal=$('#modal'),pane=$('#fields'),paper=$('#pages');
const historyStack=[],redoStack=[];
let last='',lastField='',lastTime=0,dragIndex=null;
const languageName=()=>lang==='cn'?'中文':'英文';
const template=()=>resumeTemplates.find(t=>t.id===data().style.template)||resumeTemplates[0];
function notify(text){
 clearTimeout(timer);
 const el=$('#toast');el.innerHTML=icon('check')+'<span>'+safe(text)+'</span>';el.hidden=false;
 timer=setTimeout(()=>el.hidden=true,3100);
}
function historyButtons(){
 $('#undo').disabled=!historyStack.length;$('#redo').disabled=!redoStack.length;
}
function save(field=''){
 const next=JSON.stringify(state);
 if(last&&last!==next){
  const now=Date.now();
  if(!field||field!==lastField||now-lastTime>850){
   historyStack.push(last);
   if(historyStack.length>45)historyStack.shift();
  }
  lastTime=now;lastField=field;redoStack.length=0;
 }
 last=next;historyButtons();
 try{localStorage.setItem(storage,next);localStorage.setItem(storage+'.lang',lang);$('#status').textContent='已保存到本机'}
 catch{$('#status').textContent='存储空间不足，请备份草稿'}
}
function restore(source,target){
 if(!source.length)return;
 target.push(last);last=source.pop();lastField='';
 state=JSON.parse(last);
 const detail=document.activeElement?.closest('details');
 if(detail)openKey=detail.id.slice(6);
 const y=pane.scrollTop;
 form();pane.scrollTop=y;update();
}
$('#undo').onclick=()=>restore(historyStack,redoStack);
$('#redo').onclick=()=>restore(redoStack,historyStack);
function update(field){save(field);render()}
function intro(title,caption,tag=''){
 return '<div class="titleRow"><h2>'+title+'</h2>'+(tag?'<span>'+tag+'</span>':'')+'</div><p class="hint">'+caption+'</p>';
}
function nextTab(key,label,symbol){
 return '<button class="next" data-goto="'+key+'">'+icon(symbol)+label+icon('arrow')+'</button>';
}
function infoForm(){
 const d=data(),idx=d.sections.findIndex(s=>s.kind==='summary');
 return intro('个人资料','留空的字段会自动隐藏。中英文简历可分别编辑。')+
 '<div class="fields">'+Object.entries(fields).filter(([f])=>f!=='summary').map(([f,label])=>field('info.'+f,label,d.info[f],false,['web','github'].includes(f))).join('')+
 '<div class="wide introBox">'+toggle('sections.'+idx+'.show','显示个人简介',d.sections[idx].show)+field('info.summary','简介正文（选填）',d.info.summary,true,true)+'</div><div class="wide">'+toggle('style.private','隐藏手机号',d.style.private)+'</div></div>'+nextTab('content','编辑简历内容','layers');
}
function contentForm(){
 return intro('简历内容','拖动板块标题调整顺序，展开后可编辑、改名或隐藏。')+
 '<div class="customBar"><select id="sectionKind" aria-label="新板块格式"><option value="text">自由段落</option><option value="list">分点列表</option><option value="experience">经历与时间</option></select><button class="outline" data-act="create">'+icon('plus')+'添加板块</button></div>'+data().sections.map(group).join('')+nextTab('templates','选择简历模板','grid');
}
function galleryForm(){
 return intro('简历模板','用当前简历预览效果，切换模板会保留已填内容。',resumeTemplates.length+' 款')+
 '<div class="gallery">'+resumeTemplates.map(t=>
  '<button class="card" data-template="'+t.id+'" aria-label="'+t.name+'" title="'+t.description+'" style="--theme:'+t.accent+'"><div class="sample" aria-hidden="true"><span class="tick">'+icon('check')+'</span></div><span class="cardTitle">'+t.name+'</span></button>'
 ).join('')+'</div>'+nextTab('style','调整字体与主题色','tune');
}
function selectedCard(){
 for(const b of pane.querySelectorAll('.card')){
  const chosen=b.dataset.template===data().style.template;
  b.classList.toggle('chosen',chosen);b.setAttribute('aria-pressed',String(chosen));b.querySelector('.tick').hidden=!chosen;
 }
}
function sizeSamples(){
 for(const mat of pane.querySelectorAll('.sample')){
  const sheet=mat.querySelector('.sheet');if(!sheet)continue;
  const k=Math.min((mat.clientHeight-23)/sheet.offsetHeight,(mat.clientWidth-22)/sheet.offsetWidth);
  sheet.style.transform='scale('+k+')';sheet.style.left=(mat.clientWidth-sheet.offsetWidth*k)/2+'px';sheet.style.top=(mat.clientHeight-sheet.offsetHeight*k)/2+'px';
 }
}
function previewTemplates(){
 // Use the same A4 renderer as the PDF without writing template trials to the draft.
 const d=data(),previous=d.style,canvas=$('#canvas'),scroll=canvas.scrollTop,left=canvas.scrollLeft;
 const empty=!paper.querySelector('.block'),saved=state[lang];
 if(empty&&demo)state[lang]=fresh()[lang];
 try{
  for(const t of resumeTemplates){
   data().style={...previous,template:t.id,accent:previous.template===t.id?previous.accent:t.accent};
   render();
   const mat=pane.querySelector('[data-template="'+t.id+'"] .sample');
   mat.style.cssText=paper.style.cssText;mat.style.removeProperty('transform');
   const sheet=paper.firstElementChild.cloneNode(true);sheet.inert=true;
   mat.prepend(sheet);
  }
 }finally{
  state[lang]=saved;d.style=previous;render();canvas.scrollTop=scroll;canvas.scrollLeft=left;
 }
 selectedCard();sizeSamples();
}
const swatches=['#202328','#2867ba','#365ba4','#147e92','#278769','#7252be','#9b486c','#72423c'];
function styleForm(){
 const d=data(),accent=d.style.accent;
 return intro('排版设置','调整当前语言的简历，改动会同步到右侧预览。')+
 '<div class="options"><button class="fileAction" data-goto="templates"><span class="badgeIcon">'+icon('grid')+'</span><span><b>'+template().name+'</b><small>'+template().description+'</small></span>'+icon('right')+'</button>'+
 '<div class="field">主题色<div class="swatches">'+[...new Set([template().accent,...swatches])].map(c=>'<button class="swatch '+(accent===c?'on':'')+'" style="--swatch:'+c+'" data-color="'+c+'" aria-label="选择主题色 '+c+'">'+(accent===c?icon('check'):'')+'</button>').join('')+'<input type="color" aria-label="自定义主题色" title="自定义主题色" data-path="style.accent" value="'+accent+'"></div></div>'+
 select('正文字号','size',[9,9.5,10,10.5,11,11.5,12].map(n=>[n,n+' 磅']))+
 select('章节间距','gap',[[.5,'紧凑'],[.7,'较紧凑'],[.85,'标准'],[1,'宽松'],[1.25,'加宽']])+
 toggle('style.awardDates','显示获奖时间',d.style.awardDates)+toggle('style.private','隐藏手机号',d.style.private)+
 '<button class="next" id="one">'+icon('magic')+'自动适配一页'+icon('arrow')+'</button><div class="strip">'+icon('paper')+'只调整字号与间距。如果仍放不下，将保留原排版并自动分页。</div></div>';
}
function action(id,symbol,title,desc,tone=''){
 return '<button class="fileAction" data-action="'+id+'"><span class="badgeIcon '+tone+'">'+icon(symbol)+'</span><span><b>'+title+'</b><small>'+desc+'</small></span>'+icon('right')+'</button>';
}
function exportOptions(){
 return action('pdf','paper','导出 PDF','A4 排版，适合投递和打印')+action('md','markdown','导出 Markdown','仅保存当前语言的可见内容 · .md','mint')+action('backup','backup','备份完整草稿','含双语内容、隐藏项和排版 · .json','purple');
}
function filesForm(){
 return intro('文件管理','草稿仅保存在当前设备，换设备前请备份。')+
 '<div class="actionSet">'+action('import','upload','导入文件','支持 Markdown 简历和 JSON 草稿')+
 action('paste','pen','粘贴 Markdown','从文本编辑器或笔记导入','mint')+
 '<h3>导出与备份</h3>'+exportOptions()+'<h3>工作台</h3>'+
 (native?action('shortcut','screen','创建桌面快捷方式','从桌面快速启动工作台'):'')+
 action('reset','reset',demo?'恢复示例':'恢复初始版本','仅替换当前'+languageName()+'简历')+
 action('blank','bin','清空当前内容','保留另一种语言的简历','red')+'</div>';
}
function form(){
 document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))});
 $('#language').value=lang;
 pane.innerHTML=({info:infoForm,content:contentForm,templates:galleryForm,style:styleForm,files:filesForm})[tab]();
 if(tab==='templates')previewTemplates();
}
function setPreview(flag){
 document.body.classList.toggle('preview',flag);$('#mobile').textContent=flag?'编辑':'预览';fit();sizeSamples();
}
function changeTab(key){
 tab=key;setPreview(false);form();pane.scrollTop=0;
}
$('.tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)changeTab(b.dataset.tab)};
function fit(){
 const canvas=$('#canvas'),pad=parseFloat(getComputedStyle(canvas).paddingLeft)*2;
 const w=(canvas.clientWidth-pad-2)/paper.offsetWidth,h=(canvas.clientHeight-16)/(paper.firstElementChild?.offsetHeight||1122);
 const ratio=Math.max(.20,zoom===-1?Math.min(w,h):zoom||Math.min(w,1.12,Math.max(.8,h*1.26)));
 paper.style.transform='scale('+ratio+')';$('#scale').textContent=Math.round(100*ratio)+'%';
 $('#sizer').style.cssText='width:'+Math.ceil(paper.offsetWidth*ratio)+'px;height:'+Math.ceil(paper.offsetHeight*ratio)+'px;overflow:clip';
}
function autoFit(){
 const d=data(),previous={...d.style};let ok=false;
 outer:for(const size of [11.5,11,10.5,10,9.5,9])for(const gap of [1,.85,.7,.5]){
  Object.assign(d.style,{size,gap});if(render()===1&&!invalid){ok=true;break outer}
 }
 if(!ok)d.style=previous;
 if(tab==='style'||tab==='templates')form();update();
 notify(ok?'已适配一页，正文字号为 '+d.style.size+' 磅':'内容较多，已保留原排版并自动分页');
}
$('#autoFit').onclick=autoFit;
$('#pages').onclick=e=>{
 const node=e.target.closest('[data-section]');if(!node||window.getSelection()?.toString())return;
 const id=node.dataset.section,idx=node.dataset.row;
 openKey=id;changeTab(id==='info'?'info':'content');
 const sel=id==='info'?'[data-path="info.name"]':id==='summary'?'textarea':'[data-i="'+idx+'"] input, [data-i="'+idx+'"] textarea';
 const root=id==='info'?pane:document.getElementById('group-'+id);
 const field=root?.querySelector(sel);
 if(field){field.focus({preventScroll:true});field.scrollIntoView({block:'center'})}
};

$('#fields').oninput=e=>{
 const el=e.target;if(!el.dataset.path)return;
 const keys=el.dataset.path.split('.'), key=keys.pop(),obj=keys.reduce((x,k)=>x[k],data());
 obj[key]=el.type==='checkbox'?el.checked:typeof obj[key]==='number'?Number(el.value):el.value;
 update(el.dataset.path);
 if(el.type==='color')pane.querySelectorAll('.swatch').forEach(b=>{b.classList.remove('on');b.innerHTML=''});
 const details=el.closest('details');
 if(details){
  const s=data().sections[details.dataset.index];
  details.querySelector('.group-name').textContent=sectionTitle(s);
  details.querySelector('.meta').textContent=sectionMeta(s);
  const entry=el.closest('.entry');
  if(entry)entry.querySelector('b').textContent=String(+entry.dataset.i+1).padStart(2,'0')+'　'+rowName(s,obj);
 }
};
function rebuild(open,focus){
 const scroll=$('#fields').scrollTop;
 const expanded=new Set([...document.querySelectorAll('#fields details[open]')].map(el=>el.id));
 openKey=open||'';
 form();
 for(const id of expanded){const el=document.getElementById(id);if(el)el.open=true}
 $('#fields').scrollTop=scroll;
 if(open){
  const el=document.getElementById('group-'+open);
  if(focus){const f=el.querySelector(focus);f?.focus();if(f?.select)f.select()}
  else el.querySelector('summary').scrollIntoView({block:'nearest'});
 }
 update();
}

function switchTemplate(id){
 const t=resumeTemplates.find(t=>t.id===id);
 if(!t||data().style.template===id)return;
 Object.assign(data().style,{template:id,accent:t.accent});
 selectedCard();update();$('#canvas').scrollTop=0;
}
pane.onclick=async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.goto)return changeTab(b.dataset.goto);
 if(b.dataset.template)return switchTemplate(b.dataset.template);
 if(b.dataset.color){data().style.accent=b.dataset.color;form();return update()}
 if(b.dataset.action)return runAction(b.dataset.action);
 if(b.id==='one')return autoFit();
 const a=b.dataset.act;
 if(!a)return;
 const list=data().sections;
 if(a==='create'){
  if(list.length>=106)return notify('自定义板块数量已达上限');
  const kind=$('#sectionKind').value;
  let n=1;while(list.some(s=>s.id==='custom'+n))n++;
  const id='custom'+n;
  list.push({id,kind,title:sectionTypes[kind][lang==='cn'?0:1],show:true,rows:[Array(sectionTypes[kind].length-2).fill('')]});
  rebuild(id,'input[type=text]');return;
 }
 const details=e.target.closest('details'),index=Number(details.dataset.index),s=list[index];
 if(a==='removeSection'){
  if(!s.rows||!await ask('删除这个板块？','将删除“'+sectionTitle(s)+'”及全部条目。只想暂停展示，可以关闭“显示板块”。','删除板块',true))return;
  list.splice(index,1);rebuild();return;
 }
 if(a==='earlier'||a==='later'){
  const j=index+(a==='earlier'?-1:1);
  if(list[j]){[list[index],list[j]]=[list[j],s];rebuild(s.id)}
  return;
 }
 const rows=rowsOf(s),i=Number(e.target.closest('.entry')?.dataset.i);
 if(a==='add'){
  if(rows.length>=500)return notify('该板块条目数量已达上限');
  rows.push(Array(sectionTypes[s.kind].length-2).fill(''));
 }else if(a==='delete'){if(!await ask('删除这条记录？',rowName(s,rows[i])||'这条空白记录将被移除。','确认删除',true))return;rows.splice(i,1)}
 else{const j=i+(a==='up'?-1:1);if(rows[j])[rows[i],rows[j]]=[rows[j],rows[i]]}
 openKey=s.id;const y=$('#fields').scrollTop;details.outerHTML=group(s,index);$('#fields').scrollTop=y;
 if(a==='add')$('#group-'+s.id+' .entry:last-of-type :is(input,textarea)').focus();
 update()
};


function endDrag(){dragIndex=null;pane.querySelectorAll('details').forEach(el=>el.classList.remove('moving','over'))}
pane.ondragstart=e=>{
 const box=e.target.closest('summary')?.parentElement;if(!box)return;
 dragIndex=Number(box.dataset.index);e.dataTransfer.setData('text/plain',box.id);e.dataTransfer.effectAllowed='move';box.classList.add('moving');
};
pane.ondragover=e=>{
 const box=e.target.closest('details');if(!box||dragIndex===null)return;
 e.preventDefault();pane.querySelectorAll('.over').forEach(el=>el.classList.remove('over'));box.classList.add('over');
};
pane.ondragend=endDrag;
pane.ondrop=e=>{
 const box=e.target.closest('details');if(!box||dragIndex===null)return;
 e.preventDefault();const items=data().sections,to=Number(box.dataset.index),from=dragIndex;endDrag();
 if(to===from)return;
 const [moved]=items.splice(from,1);items.splice(to,0,moved);rebuild();
};
function showModal(title,symbol,body,tone=''){
 modal.classList.remove('wideModal');
 modal.innerHTML='<div class="row"><span class="badgeIcon '+tone+'">'+icon(symbol)+'</span><h2 id="modalTitle">'+safe(title)+'</h2><button class="close" aria-label="关闭" data-dismiss>'+icon('close')+'</button></div>'+body;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
modal.addEventListener('click',e=>{
 if(e.target===modal){
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
 }
 if(e.target.closest('[data-dismiss]'))modal.close();
 const action=e.target.closest('[data-action]')?.dataset.action;
 if(action){modal.close();runAction(action)}
});
function alertUser(title,details){
 showModal(title,'warning','<p class="dialogText">'+safe(details)+'</p><div class="actions"><button class="primary" data-dismiss>知道了</button></div>','red');
}
function ask(title,text,label,danger=false){
 return new Promise(resolve=>{
  showModal(title,danger?'bin':'paper','<p class="dialogText">'+safe(text)+'</p><div class="actions"><button class="outline" data-dismiss>取消</button><button id="confirm" class="'+(danger?'destructive':'primary')+'">'+safe(label)+'</button></div>',danger?'red':'');
  let ok=false;
  $('#confirm').onclick=()=>{ok=true;modal.close()};
  function done(){
   if(modal.open)return;
   modal.removeEventListener('close',done);
   resolve(ok);
  }
  modal.addEventListener('close',done);
 });
}
function blank(){
 const d=structuredClone(data());
 Object.keys(fields).forEach(f=>d.info[f]='');
 Object.keys(schema).forEach(k=>d[k]=[]);
 d.sections=makeSections(lang);return d;
}
function download(format){
 const md=format==='md', filename=md?(data().info.name.trim()||'简历')+'.md':'简历草稿-'+new Date().toISOString().slice(0,10)+'.json';
 try{
  const text=md?ResumeMarkdown.encode(data(),lang):JSON.stringify(state,null,2);
  if(native)return native.postMessage((md?'markdown:':'backup:')+text);
  const url=URL.createObjectURL(new Blob([text],{type:md?'text/markdown;charset=utf-8':'application/json'}));
  const a=document.createElement('a');a.download=filename.replace(/[\\/:*?"<>|]/g,'_');a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }catch(err){alertUser('导出失败',err.message||'请检查当前简历内容。')}
}
async function importDraft(text,md){
 try{
  if(text.length>2000000)throw Error('文件过大，请选用小于 2 MB 的文件。');
  text=text.replace(/^\uFEFF/,'');
  let draft,desc;
  if(md){
   const d=ResumeMarkdown.decode(text,lang,blank());
   draft=parse(JSON.stringify({...state,[lang]:d}));
   const names=d.sections.filter(s=>s.show&&(s.kind==='summary'?d.info.summary:(s.rows||d[s.kind])?.length)).map(sectionTitle);
   desc=(d.info.name||'未填写姓名')+' · '+(names.join('、')||'基本资料')+'。导入将替换当前'+languageName()+'简历的全部文字，包括隐藏内容，保留排版。建议先备份完整草稿。';
  }else{
   draft=parse(text);
   desc='将恢复“'+(draft.cn.info.name||'未命名')+'”的中文草稿和“'+(draft.en.info.name||'未命名')+'”的英文草稿，包括排版与隐藏字段。';
  }
  if(!await ask(md?'导入 Markdown 简历？':'恢复双语草稿？',desc,'确认导入'))return;
  state=draft;openKey='';changeTab('info');update();$('#canvas').scrollTop=0;notify('导入完成，可使用撤销恢复原内容');
 }catch(err){alertUser('无法导入简历',md?(err.message||'请检查 Markdown 内容与格式。'):'请选择由简历工作台备份的有效 JSON 草稿。当前内容已保留。')}
}
async function readFile(file){
 if(!file)return;
 if(file.size>2000000||!/\.(md|markdown|json)$/i.test(file.name))return alertUser('不支持这个文件','请使用不超过 2 MB 的 .md、.markdown 或 .json 文件。');
 try{await importDraft(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()),!file.name.toLowerCase().endsWith('.json'))}
 catch{alertUser('读取失败','请确认文件可读，并使用 UTF-8 编码。')}
}
function showImport(){
 showModal('导入简历','upload','<button id="browse" class="zone">'+icon('upload')+'<b>选择文件或拖到这里</b><small>Markdown 或 JSON · 最大 2 MB</small></button><div class="actionSet">'+action('paste','pen','粘贴 Markdown','直接从剪贴板粘贴简历内容','mint')+'</div><p class="hint" style="margin:14px 0 0">Markdown 仅替换当前'+languageName()+'简历，JSON 会恢复双语草稿。导入前会再次确认。</p>');
 const drop=$('#browse');
 drop.onclick=()=>$('#file').click();
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();modal.close();readFile(e.dataTransfer.files[0])};
}
$('#file').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file){modal.close();readFile(file)}};
function runAction(id){
 if(id==='import')return showImport();
 if(id==='pdf')return $('#pdf').click();
 if(id==='md'||id==='backup')return download(id);
 if(id==='shortcut')return native?.postMessage('shortcut');
 if(id==='paste'){
  showModal('粘贴 Markdown','markdown','<p class="dialogText">用 # 写姓名，## 写板块标题，### 写项目或经历，短横线列出要点。</p><textarea aria-label="Markdown 文本" id="pasteText" spellcheck="false" placeholder="# 林小满&#10;&#10;- 邮箱：lin@example.com&#10;&#10;## 项目经历&#10;&#10;### 校园活动平台 | 2025&#10;- 开发活动报名与签到功能。"></textarea><div class="actions"><button class="outline" data-dismiss>取消</button><button class="primary" id="readText">识别内容</button></div>','mint');
  modal.classList.add('wideModal');$('#pasteText').focus();
  $('#readText').onclick=()=>{const text=$('#pasteText').value;modal.close();importDraft(text,true)};
  return;
 }
 if(id==='blank'||id==='reset'){
  const clear=id==='blank';
  ask(clear?'清空当前简历？':demo?'恢复示例简历？':'恢复初始简历？','将替换当前'+languageName()+'简历，另一种语言不受影响。建议先备份草稿。',clear?'清空内容':'确认恢复',true).then(ok=>{
   if(!ok)return;
   state[lang]=clear?blank():fresh()[lang];openKey='';changeTab('info');update();notify('已更新当前简历，可使用撤销恢复');
  });
 }
}
$('#import').onclick=showImport;
$('#more').onclick=()=>showModal('导出与备份','download','<p class="dialogText">当前为'+languageName()+'简历 · '+safe(template().name)+'</p><div class="actionSet">'+exportOptions()+'</div>');
$('#help').onclick=()=>showModal('使用帮助','help',
 '<dl><dt>怎样快速编辑？</dt><dd>点击预览里的姓名、项目或要点可定位到相应字段。在「内容」中拖动板块标题可以排序。</dd>'+
 '<dt>如何换模板？</dt><dd>在「模板」中点击缩略图即可切换，内容和隐藏设置保持不变。在「排版」中调整字号、间距和主题色。</dd>'+
 '<dt>怎样保存或迁移？</dt><dd>草稿保存在本机。点击「文件」备份 JSON，可在其他设备恢复双语完整草稿。Markdown 只导出当前语言可见文字。</dd>'+
 '<dt>导出 PDF</dt><dd>'+(native?'选择文件位置直接保存。':'在打印窗口选择“另存为 PDF”，纸张 A4、无边距，关闭页眉页脚并开启背景图形。')+'</dd>'+
 '<dt>快捷键</dt><dd>Ctrl + Z 撤销，Ctrl + Shift + Z 重做。Ctrl + S 备份，Ctrl + P 导出 PDF。</dd></dl>'+
 '<div class="about"><strong>ResumeStudio 2.0.2<span>永久免费</span></strong>'+
 '<span>© 2026 wenjiejiang0312</span><span>草稿只保存在本机，导出的简历不含水印。</span></div>');
$('#language').onchange=e=>{lang=e.target.value;openKey='';lastField='';form();update();$('#canvas').scrollTop=0};
for(const [id,step]of [['plus',.1],['minus',-.1],['fit',0],['fitPage',-1],['scale',1]]){
 $('#'+id).onclick=()=>{
  const w=($('#canvas').clientWidth-2*parseFloat(getComputedStyle($('#canvas')).paddingLeft)-2)/paper.offsetWidth;
  zoom=step===0?w:Math.abs(step)===1?step:Math.max(.2,Math.min(2,parseInt($('#scale').textContent)/100+step));fit();
 };
}
$('#mobile').onclick=()=>setPreview(!document.body.classList.contains('preview'));
window.addEventListener('resize',()=>{if(zoom>0)zoom=0;fit();sizeSamples()});
$('#pdf').onclick=()=>{
 if(invalid)return;
 if(native){$('#pdf').disabled=true;native.postMessage('pdf')}else window.print();
};
if(native)native.addEventListener('message',e=>{
 $('#pdf').disabled=invalid;
 if(!e.data||typeof e.data!=='string')return;
 if(e.data.startsWith('error:'))alertUser('操作未完成',e.data.slice(6));else notify(e.data);
});
document.addEventListener('keydown',e=>{
 if(modal.open||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey)return;
 const id=({s:'backup',p:'pdf',z:e.shiftKey?'redo':'undo',y:'redo'})[e.key.toLowerCase()];
 if(!id)return;
 e.preventDefault();if(id==='backup')download(id);else $('#'+id).click();
});
let savedDraft=false;
try{
 const raw=localStorage.getItem(storage);
 if(raw){state=parse(raw);savedDraft=true}
 if(localStorage.getItem(storage+'.lang')==='en')lang='en';
 $('#status').textContent=raw?'已载入本机草稿':demo?'示例简历 · 本机保存':'仅保存在本机';
}catch{alertUser('未能读取本机草稿','当前显示初始内容。请先在「文件」中导入有效备份，避免覆盖原始数据。')}
const requested=resumeTemplates.find(t=>t.id===new URLSearchParams(location.search).get('template'));
if(!savedDraft&&requested)Object.assign(data().style,{template:requested.id,accent:requested.accent});
last=JSON.stringify(state);historyButtons();
render();form();
if(savedDraft&&requested&&requested.id!==data().style.template){
 ask('切换到“'+requested.name+'”？','本机已有草稿。只会调整模板和主题色，已填内容将保留。','应用模板').then(ok=>{if(ok)switchTemplate(requested.id)});
}
