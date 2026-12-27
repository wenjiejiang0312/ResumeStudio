// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
// A text interchange format. Only the fields shown on the current résumé are exported.
const ResumeMarkdown = (() => {
  'use strict';
  const contacts = {
    name: ['姓名', 'Name', '名字', 'full name'],
    role: ['求职意向', 'Role', '职位', '求职方向', '岗位', '方向 / 职位', 'position', 'job title', 'title'],
    phone: ['手机', 'Phone', '手机号', '电话', '联系电话', '手机号码', 'mobile', 'tel'],
    email: ['邮箱', 'Email', '电子邮箱', '邮件', 'e-mail'],
    github: ['GitHub', 'GitHub', 'GitHub 地址'],
    web: ['个人主页', 'Website', '主页', '网站', '博客', '网址', '网站地址', 'web', 'portfolio', 'blog']
  };
  const titles = {
    summary: ['个人简介', 'Profile', '个人总结', '简介', '自我评价', '关于我', 'summary', 'personal profile', 'about me', 'professional summary'],
    education: ['教育背景', 'Education', '教育经历', '教育', '学历', 'academic background'],
    skills: ['技术技能', 'Technical Skills', '专业技能', '技能', '技术栈', '技能特长', 'skills', 'technologies'],
    awards: ['竞赛获奖', 'Competition Awards', '获奖经历', '获奖情况', '荣誉奖项', '荣誉与奖项', '奖项', '荣誉', 'awards', 'honors', 'honors and awards'],
    credentials: ['证书与培训', 'Certifications & Training', '证书', '资格证书', '技能证书', '证书与荣誉', 'certifications', 'certificates'],
    projects: ['项目经历', 'Projects', '项目', '项目经验', '个人项目', '项目实践', 'project experience', 'selected projects'],
    experience: ['经历与时间', 'Experience', '工作经历', '实习经历', '工作经验', '实习经验', '实践经历', 'work experience', 'internships', 'employment'],
    text: ['自定义段落', 'Custom Section'],
    list: ['自定义列表', 'Highlights']
  };
  const tables = {
    education: [['学校', '专业与学历', '就读时间'], ['School', 'Degree and major', 'Dates']],
    awards: [['获奖时间', '赛事名称', '奖项'], ['Date', 'Competition', 'Award']],
    skills: [['技能类别', '技能列表'], ['Category', 'Skills']],
    credentials: [['类别', '说明'], ['Category', 'Details']]
  };
  const pairs = Object.entries;
  const find = (groups, label) => pairs(groups).find(([, names]) =>
    names.some(name => name.toLowerCase() === label.trim().toLowerCase()))?.[0];
  const linesOf = s => s.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const meaningful = row => row.some(cell => cell.trim());
  const isJob = k => k === 'projects' || k === 'experience';
  const bullet = /^(?:[-+*•]|\d+[.)])\s+/;
  const subhead = /^#{3,6}(?:\s+|$)/;
  const header = /^(#{1,2})\s+(.+)$/;
  const divider = /^(?:-{3,}|_{3,}|\*{3,})$/;
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '|': '&#124;', '｜': '&#65372;' };
  function escape(s) {
    return s.trim().replace(/[&<>|｜]/g, c => entities[c])
      .replace(/[\\*`[\]~]/g, '\\$&').replace(/__/g, '\\_\\_')
      .replace(/^(?:#+|[+_-])(?=\s|$)/, '\\$&').replace(/^-{3,}$/, '\\$&').replace(/^•\s/, '&#8226; ')
      .replace(/^(\d+)([.)])(?=\s)/, '$1\\$2');
  }
  function encode(d, lang) {
    const ix = lang === 'en' ? 1 : 0, info = d.info, blocks = [];
    if (info.name.trim()) blocks.push('# ' + escape(info.name));
    const meta = [];
    for (const [key, labels] of pairs(contacts)) {
      if (key === 'name' || !info[key].trim() || (key === 'phone' && d.style.private)) continue;
      meta.push('- ' + labels[ix] + (ix ? ': ' : '：') + escape(info[key]));
    }
    if (meta.length) blocks.push(meta.join('\n'));
    for (const section of d.sections) {
      if (!section.show) continue;
      const k = section.kind, title = section.title.trim() || titles[k][ix];
      let rows = (k === 'summary' ? [[info.summary]] : section.rows || d[k]).filter(meaningful);
      if (k === 'awards') rows = rows.filter(r => meaningful(r.slice(1)));
      if (!rows.length) continue;
      // A type hint only for ambiguous / user-defined headings. No hidden résumé data.
      const hint = section.rows || find(titles, title) !== k ? ' <!-- rs:' + k + ' -->' : '';
      blocks.push('## ' + escape(title) + hint);
      if (tables[k]) {
        const skip = k === 'awards' && (d.style.awardDates === false || !rows.some(r => r[0].trim())) ? 1 : 0;
        const labels = tables[k][ix].slice(skip);
        const row = cols => '| ' + cols.join(' | ') + ' |';
        blocks.push([row(labels), row(labels.map(() => '---')), ...rows.map(cols =>
          row(cols.slice(skip).map(value => value.split(/\r?\n/).map(escape).join('<br>'))))].join('\n'));
      } else if (isJob(k)) {
        for (const [name, date, body] of rows) {
          const label = escape(name) + (date.trim() ? ' | ' + escape(date) : '');
          blocks.push('### ' + label + (body.trim() ? '\n\n' + linesOf(body).map(l => '- ' + escape(l)).join('\n') : ''));
        }
      } else {
        for (const [body] of rows) {
          blocks.push(linesOf(body).map(l => (k === 'list' ? '- ' : '') + escape(l)).join(k === 'list' ? '\n' : '  \n'));
        }
      }
    }
    if (!blocks.length) throw Error('当前简历没有可导出的内容');
    return blocks.join('\n\n') + '\n';
  }

  // Parse text only. Never evaluate HTML, follow links or load resources in an imported file.
  const escaped = s => s.replace(/\\([\\|*`~[\]#>+_.)-])/g, (_, c) => '&#' + c.charCodeAt(0) + ';');
  const decoded = Object.fromEntries(pairs(entities).map(([c, entity]) => [entity, c]));
  decoded['&#8226;'] = '•';
  function plain(raw, useUrl = false) {
    return escaped(raw.trim()).replace(/<br\s*\/?>/gi, '\n')
      .replace(/!?\[([^\]\n]{0,500})\]\(([^()\n]{1,2000})\)/g, (_, label, url) => useUrl ? url : label || url)
      .replace(/<((?:https?:\/\/|mailto:|tel:)[^<>\s]+|[^\s<>@]+@[^\s<>@]+)>/gi, '$1')
      .replace(/(\*\*|__|`|~~)([^\n]{1,1000}?)\1/g, '$2')
      .replace(/&(?:amp|lt|gt|#\d{1,5});/g, e => decoded[e] || (/^&#/.test(e) && Number(e.slice(2, -1)) < 128
        ? String.fromCharCode(Number(e.slice(2, -1))) : e)).trim();
  }
  const split = s => escaped(s).split(/[|｜]/).map(c => c.trim());
  const strip = s => s.replace(bullet, '').replace(subhead, '').trim();
  const isDate = s => /(?:^|\D)(?:19|20)\d{2}(?:\D|$)/.test(s);
  function readHeader(lines, info) {
    const extra = [];
    for (const line of lines) {
      for (const token of split(strip(line.replace(/^>\s*/, '')))) {
        const v = plain(token, true).replace(/^(?:mailto|tel):/i, '');
        if (!v) continue;
        const label = v.match(/^([^：:]{1,30})[：:]\s*(.*)$/);
        const key = label && find(contacts, label[1]);
        if (key) info[key] = label[2].replace(/^(?:mailto|tel):/i, '');
        else if (/^[^@\s]+@[^@\s]+$/.test(v)) info.email = v;
        else if (/^\+?[\d()\s-]{6,25}\d$/.test(v)) info.phone = v;
        else if (/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(v)) info.github = v;
        else if (/^(?:https?:\/\/|www\.)/i.test(v)) info.web = v;
        else if (!info.name && v.length <= 36 && !bullet.test(line)) info.name = v;
        else if (!info.role && v.length <= 60) info.role = v;
        else extra.push(plain(token));
      }
    }
    return extra;
  }
  function readRows(k, lines) {
    const rows = [];
    let dateColumn = -1, heading = null;
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      if (!raw) continue;
      const table = raw.startsWith('|') || raw.endsWith('|');
      const content = strip(raw).replace(/^\||\|$/g, '');
      const cells = split(content).map(s => plain(s));
      if (i + 1 < lines.length && lines[i + 1].includes('|') &&
          split(lines[i + 1].replace(/^\||\|$/g, '')).every(c => /^:?-+:?$/.test(c))) {
        dateColumn = cells.findIndex(c => /时间|日期|年份|年月|date|year|period/i.test(c));
        i++;
        continue;
      }
      if (!meaningful(cells)) continue;
      if (k === 'education' || k === 'awards') {
        if (k === 'education' && heading && bullet.test(raw) && !table && cells.length === 1) {
          const j = isDate(cells[0]) && !heading[2] ? 2 : 1;
          heading[j] = [heading[j], cells[0]].filter(Boolean).join(' · ');
          continue;
        }
        let j = dateColumn;
        if (j < 0 && !table) j = cells.findIndex(c => isDate(c) && c.length <= 32);
        if (j < 0 && cells.length >= 3) j = k === 'awards' ? 0 : cells.length - 1;
        const date = j >= 0 && cells.length > 1 ? cells.splice(j, 1)[0] : '';
        const first = cells.shift() || '', rest = cells.join(' | ');
        const row = k === 'awards' ? [date, first, rest] : [first, rest, date];
        rows.push(row);
        heading = subhead.test(raw) ? row : null;
      } else {
        if (cells.length === 1) {
          const pair = cells[0].match(/^([^：:]{1,48})[：:]\s*(.+)$/);
          if (pair) rows.push([pair[1], pair[2]]);
          else rows.push(['', cells[0]]);
        } else rows.push([cells.shift(), cells.join(' | ')]);
      }
    }
    return rows;
  }
  function readJobs(lines) {
    const rows = [];
    let row;
    for (const raw of lines) {
      if (!raw) continue;
      const title = subhead.test(raw) || /^(?:\*\*|__)[^*]+(?:\*\*|__)(?:\s*[|｜].*)?$/.test(raw);
      if (title || (!row && !bullet.test(raw))) {
        const cols = split(strip(raw)).map(s => plain(s));
        let date = cols.length > 1 ? cols.pop() : '';
        if (!subhead.test(raw) && cols.length === 1 && isDate(cols[0]) && !isDate(date)) {
          [cols[0], date] = [date, cols[0]];
        }
        row = [cols.join(' | '), date, ''];
        rows.push(row);
      } else {
        if (!row) { row = ['', '', '']; rows.push(row); }
        const detail = plain(strip(raw));
        if (detail) row[2] += (row[2] ? '\n' : '') + detail;
      }
    }
    return rows.filter(meaningful);
  }
  function decode(text, lang, blank) {
    if (typeof text !== 'string' || !text.trim()) throw Error('Markdown 文件为空');
    if (text.length > 2000000) throw Error('Markdown 内容过长，请使用 2 MB 以内的文件');
    const d = structuredClone(blank), base = d.sections.filter(s => !s.rows);
    for (const field of Object.keys(contacts)) d.info[field] = '';
    d.info.summary = '';
    for (const key of [...Object.keys(tables), 'projects']) d[key] = [];
    d.sections = [];
    const before = [], chunks = [], lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
    let current = before, hasNameHeading = false;
    for (let raw of lines) {
      raw = raw.trim();
      if (raw.length > 16000) throw Error('Markdown 单行过长，请拆分后导入');
      if (divider.test(raw) || /^<!--.*-->$/.test(raw)) continue;
      const h = raw.match(header);
      if (!h) { current.push(raw); continue; }
      const hint = h[2].match(/\s*<!--\s*rs:([a-z]+)\s*-->$/);
      const title = plain(h[2].slice(0, hint?.index));
      const kind = hint && Object.hasOwn(titles, hint[1]) ? hint[1] : find(titles, title);
      if (!kind && /^(个人信息|联系方式|基本资料|基本信息|contact(?: info(?:rmation)?)?)$/i.test(title)) {
        current = before;
      } else if (h[1] === '#' && !kind && !hasNameHeading && !chunks.length) {
        hasNameHeading = true;
        if (!/^(个人简历|简历|résumé|resume|cv)$/i.test(title)) before.unshift(h[2]);
      } else {
        current = [];
        chunks.push({ title, kind, lines: current });
      }
    }
    const extra = readHeader(before, d.info);
    if (extra.length) chunks.unshift({ title: titles.summary[lang === 'en' ? 1 : 0], kind: 'summary', lines: extra });
    let count = 0;
    const used = new Set();
    for (const chunk of chunks) {
      const nonempty = chunk.lines.filter(Boolean);
      if (!nonempty.length) continue;
      const k = chunk.kind || (nonempty.some(l => subhead.test(l)) ? 'experience' :
        nonempty.every(l => bullet.test(l)) ? 'list' : 'text');
      const title = chunk.title || titles[k][lang === 'en' ? 1 : 0];
      if (k === 'summary') {
        const summary = nonempty.map(s => plain(strip(s))).join('\n');
        d.info.summary = [d.info.summary, summary].filter(Boolean).join('\n');
      } else if (tables[k] || k === 'projects') {
        const rows = k === 'projects' ? readJobs(chunk.lines) : readRows(k, chunk.lines);
        if (d[k].length + rows.length > 500) throw Error('每个板块最多支持 500 条记录');
        d[k].push(...rows);
      } else {
        if (++count > 100) throw Error('最多支持 100 个自定义板块');
        const rows = k === 'experience' ? readJobs(chunk.lines) : chunk.lines.join('\n').split(/\n{2,}/)
          .map(p => [linesOf(p).map(l => plain(k === 'list' ? strip(l) : l)).join('\n')]).filter(meaningful);
        d.sections.push({ id: 'custom' + count, kind: k, title, show: true, rows });
        continue;
      }
      if (!used.has(k)) d.sections.push({ id: k, kind: k, title, show: true });
      used.add(k);
    }
    d.sections.push(...base.filter(s => !used.has(s.id)));
    if (d.sections.some(s => (s.rows || d[s.kind])?.length > 500)) throw Error('每个板块最多支持 500 条记录');
    if (!Object.values(d.info).some(Boolean) && !d.sections.some(s => (s.rows || d[s.kind])?.length))
      throw Error('没有识别到简历内容，请检查 Markdown 标题和正文');
    return d;
  }
  return { encode, decode };
})();
