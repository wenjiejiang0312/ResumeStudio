// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
'use strict';

// Template identifiers are part of the draft format. Keep them stable.
const resumeTemplates = [
  {id:'classic', name:'经典极简', description:'黑白单栏，紧凑分节', accent:'#202328'},
  {id:'breeze', name:'晴空横幅', description:'浅色页眉，清晰分组', accent:'#2867ba'},
  {id:'duo', name:'雾蓝双栏', description:'左侧资料，右侧经历', accent:'#365ba4'},
  {id:'folio', name:'学术书页', description:'居中衬线，细线分节', accent:'#72423c'},
  {id:'margin', name:'左栏索引', description:'左侧标题，右侧正文', accent:'#5660a8'},
  {id:'timeline', name:'光轨履历', description:'圆点纵线，顺序阅读', accent:'#147e92'}
];

function resumeHeader(info, style, cn) {
  const links = [];
  function add(type, text, url) {
    if (!text.trim()) return;
    const icon = {
      phone:'<rect x="5" y="2" width="10" height="16" rx="2"/><path d="M9 15h2"/>',
      email:'<rect x="2" y="4" width="16" height="12" rx="2"/><path d="m3 6 7 5 7-5"/>',
      github:'<path d="M12 8a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2m-3-3a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6L9 5"/>',
      web:'<circle cx="10" cy="10" r="8"/><ellipse cx="10" cy="10" rx="3.5" ry="8"/><path d="M2 10h16"/>'
    }[type];
    links.push('<a href="'+safe(url)+'"><svg aria-hidden="true" viewBox="0 0 20 20">'+icon+'</svg><span>'+safe(text.trim())+'</span></a>');
  }
  if (!style.private) add('phone', info.phone, 'tel:'+info.phone.replace(/[^+0-9]/g,''));
  add('email', info.email, 'mailto:'+info.email.trim());
  for (const key of ['github','web']) {
    const raw = info[key].trim();
    if (!raw) continue;
    const host = raw.replace(/^https?:\/\//i,'');
    add(key, key==='web' ? (cn?'个人主页':'Website') : host, (/^http:\/\//i.test(raw)?'http://':'https://')+host);
  }
  const name = info.name.trim() ? '<h1>'+safe(info.name.trim())+'</h1>' : '';
  const role = info.role.trim() ? '<b>'+safe(info.role.trim())+'</b>' : '';
  return (name || role ? '<div class="identity">'+name+role+'</div>' : '') +
    (links.length ? '<div class="contacts">'+links.join('')+'</div>' : '');
}

// A heading, first item title and first line always move together. Each remaining
// bullet is independently pageable and points back to its original editable row.
function resumeBlocks(section, d) {
  const blocks = [];
  const kind = section.kind;
  const rows = kind==='summary' ? [[d.info.summary]] : rowsOf(section);
  rows.forEach((row, index) => {
    const [a,b,c] = row.map(value => safe(value.trim()));
    if (kind==='awards' ? !b&&!c : !row.some(value => value.trim())) return;
    function add(html, text='', cls='') {
      const title = blocks.length===0 ? sectionTitle(section) : '';
      blocks.push({section:section.id, index, kind, title, html, text, cls});
    }
    if (kind==='projects' || kind==='experience') {
      const bullets = row[2].trim().split('\n').filter(line => line.trim());
      const title = a||b ? '<div class="pt"><h3>'+a+'</h3>'+(b?'<time>'+b+'</time>':'')+'</div>' : '';
      add(title, bullets.shift(), 'bullet');
      for (const line of bullets) add('',line,'bullet');
    } else if (kind==='awards') {
      const dated = d.style.awardDates && a;
      add('<div class="prize'+(dated?'':' undated')+'">'+(dated?'<time>'+a+'</time>':'')+'<span>'+b+'</span><strong>'+c+'</strong></div>');
    } else if (['summary','text','list'].includes(kind)) {
      for (const line of row[0].trim().split('\n').filter(t => t.trim())) add('',line,kind==='list'?'bullet':'prose');
    } else if (kind==='education') {
      add('<div class="degree"><b>'+a+'</b><span>'+b+'</span><time>'+c+'</time></div>');
    } else {
      add('<div class="line"><b>'+a+'</b><span>'+b+'</span></div>');
    }
  });
  return blocks;
}

function render() {
  const d = data(), cn = lang==='cn', pages = $('#pages');
  const template = resumeTemplates.find(t => t.id===d.style.template) || resumeTemplates[0];
  const title = cn?'个人简历':'CV';
  const profile = resumeHeader(d.info, d.style, cn);
  const groups = d.sections.filter(s => s.show).map(s => ({kind:s.kind, blocks:resumeBlocks(s,d)})).filter(g => g.blocks.length);
  const isRail = g => ['education','skills','credentials'].includes(g.kind);
  const hasMain = groups.some(g => !isRail(g));
  const duo = template.id==='duo' && groups.length && (profile || (hasMain && groups.some(isRail)));
  document.title = (d.info.name||'Resume')+' - '+title;
  pages.replaceChildren();
  pages.style.setProperty('--size',d.style.size+'pt');
  pages.style.setProperty('--accent',d.style.accent || template.accent);
  pages.style.setProperty('--gap',d.style.gap+'em');
  invalid = false;
  let sheet, flow, rail;

  function startPage() {
    const first = pages.childElementCount===0;
    sheet = document.createElement('div');
    sheet.className = 'sheet '+lang;
    sheet.lang = cn?'zh-CN':'en';
    sheet.dataset.template = template.id;
    if (first && duo) {
      sheet.classList.add('duo-layout');
      sheet.innerHTML = '<div class="paper-side"><div class="paper-flow"></div></div><div class="paper-main"><div class="paper-flow"></div></div>';
      rail = sheet.firstChild.firstChild;
      flow = sheet.lastChild.firstChild;
    } else {
      sheet.innerHTML = '<div class="paper-flow"></div>';
      flow = sheet.firstChild;
    }
    pages.appendChild(sheet);
    if (!first) {
      const head = document.createElement('div');
      head.className = 'continued';
      head.textContent = (d.info.name.trim() ? d.info.name.trim()+'　·　' : '')+title+'　/　'+pages.childElementCount;
      flow.appendChild(head);
    }
  }
  function draw(item, target) {
    const node = document.createElement('div');
    node.className = 'block'+(item.title?' section-start':'');
    node.dataset.section = item.section;
    if (item.index!=null) node.dataset.row = item.index;
    const html = item.html + (item.text ? '<p class="'+item.cls+'">'+safe(item.text)+'</p>' : '');
    node.innerHTML = (item.title?'<h2>'+safe(item.title)+'</h2>':'')+'<div class="paper-body">'+html+'</div>';
    target.appendChild(node);
    return node;
  }
  function tooTall(node) {
    // offset* is unaffected by the preview's CSS zoom transform.
    return node.offsetTop+node.offsetHeight > node.parentElement.clientHeight;
  }
  function put(item) {
    let node = draw(item,flow);
    if (tooTall(node) && node.previousElementSibling?.classList.contains('block') &&
        (!item.text || node.offsetHeight < flow.clientHeight*.65 || node.offsetTop > flow.clientHeight*.7)) {
      startPage();
      flow.appendChild(node);
    }
    // Extremely long free text can exceed even a fresh sheet. Split only its
    // paragraph, never the heading or a surrogate pair, then continue on A4.
    while (tooTall(node) && item.text) {
      const p = node.querySelector('p');
      let lo = 0, hi = item.text.length;
      while (lo+1 < hi) {
        const mid = Math.floor((lo+hi)/2);
        p.textContent = item.text.slice(0,mid);
        if (tooTall(node)) hi=mid; else lo=mid;
      }
      if (/[\uD800-\uDBFF]/.test(item.text[lo-1])) lo--;
      const space = item.text.lastIndexOf(' ',lo-1);
      if (space>lo-40 && space>lo*.8) lo=space+1;
      if (lo<=0) { p.textContent=item.text; break; }
      p.textContent = item.text.slice(0,lo);
      item = {...item, title:'', html:'', text:item.text.slice(lo), cls:item.cls.includes('bullet')?'bullet carry':'prose'};
      startPage();
      node = draw(item,flow);
    }
    if (tooTall(node)) invalid=true;
  }

  startPage();
  if (profile) {
    const info = {section:'info',html:profile};
    if (rail) {
      const node = draw(info,rail);
      if (tooTall(node)) invalid=true;
    } else put(info);
  }
  // Test each side section as a whole. If the column is full, put that section
  // in the main flow at its original position. Continuations use full width.
  if (rail && hasMain) {
    for (const group of groups.filter(isRail)) {
      const nodes = group.blocks.map(item => draw(item,rail));
      if (tooTall(nodes[nodes.length-1]) || rail.scrollWidth>rail.clientWidth+1) {
        nodes.forEach(node => node.remove());
      } else group.inRail=true;
    }
    if (!rail.childElementCount) {
      sheet.classList.remove('duo-layout');
      sheet.replaceChildren(flow);
    }
  }
  for (const group of groups) {
    if (!group.inRail) group.blocks.forEach(put);
  }
  if (flow.querySelector('.block') && ['classic','folio'].includes(template.id)) {
    const tail = document.createElement('div');
    tail.className = 'tail';
    flow.appendChild(tail);
    if (tooTall(tail)) tail.remove();
  }
  for (const column of pages.querySelectorAll('.paper-flow')) {
    if (column.scrollWidth>column.clientWidth+1 || column.scrollHeight>column.clientHeight+1) invalid=true;
  }
  $('#count').textContent = invalid?'单项过长，请拆分或缩小字号':pages.childElementCount+' 页';
  $('#pdf').disabled = invalid;
  fit();
  return pages.childElementCount;
}
