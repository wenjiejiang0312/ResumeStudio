// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8');
const {encode, decode} = vm.runInThisContext('(()=>{\n' + read('markdown.js') + '\nreturn ResumeMarkdown;})()');
const sample = JSON.parse(read('sample.json'));
const labels = {
  summary: ['个人简介', 'Profile'], education: ['教育背景', 'Education'],
  skills: ['技术技能', 'Technical Skills'], awards: ['竞赛获奖', 'Competition Awards'],
  credentials: ['证书与培训', 'Certifications & Training'], projects: ['项目经历', 'Projects']
};
function blank(lang = 'cn') {
  const sections = Object.entries(labels).map(([id, titles]) => ({
    id, kind: id, title: titles[lang === 'en' ? 1 : 0], show: true
  }));
  const style = { size: 10.5, awardDates: true, private: false, accent: '#3871bd' };
  const info = Object.fromEntries(Object.keys(sample[lang].info).map(k => [k, '']));
  return { info, style, sections, education: [], skills: [], awards: [], credentials: [], projects: [] };
}
const data = lang => ({ ...blank(lang), ...structuredClone(sample[lang]) });
const cn = md => decode(md, 'cn', blank());
for (const lang of ['cn','en']) {
  const d = data(lang);
  const raw = encode(d, lang);
  assert.deepEqual(decode('\uFEFF' + raw.replaceAll('\n', '\r\n'), lang, blank(lang)), d);
  assert.ok(raw.startsWith('# ' + d.info.name));
  assert.equal(decode(raw.replace(d.info.name, 'Alex'), lang, blank(lang)).info.name, 'Alex');
}
{
  const d = data('cn');
  d.sections[2].title = '工具箱';
  d.sections.push(
    { id:'custom1', kind:'text', title:'补充', show:true, rows:[['第一段\n第二行'],['第二段']] },
    { id:'custom2', kind:'list', title:'擅长', show:true, rows:[['第一点\n第二点'],['第三点']] },
    { id:'custom3', kind:'experience', title:'实习经历', show:true, rows:[['示例公司','2025', '开发\n发布']] }
  );
  d.info.github = 'https://github.com/example/demo?q=x&lang=en';
  d.info.phone = '+86 12345678901';
  d.info.summary = '## 测试\n- 第二条\nC++ & C# | F#\n[字面](example.com)\n**abc**\n<hello> `code` | ~42~';
  d.projects[0] = ['标题 | 复合｜名称', '', '第一行\n### 第二行\n1. 第三行\n测试 \\backslash'];
  d.credentials.push(['说明','多行\n说明 | 保留 <br>']);
  d.awards.push(['','全国挑战赛','特等奖']);
  const raw = encode(d, 'cn');
  const ref = blank();
  assert.deepEqual(decode(raw, 'cn', ref), d);
  assert.deepEqual(ref, blank());
}
{
  const d = data('cn');
  d.sections.find(s => s.kind === 'summary').show = false;
  d.info.summary = 'SECRET1';
  d.info.phone = 'SECRET2';
  d.style.private = true;
  d.style.awardDates = false;
  d.awards = [['SECRET3', '比赛', '金奖']];
  d.sections.push({ id:'custom2', kind:'text', title:'SECRET4', show:false, rows:[['SECRET5']] });
  const raw = encode(d, 'cn');
  assert.doesNotMatch(raw, /SECRET|获奖时间/);
  const back = cn(raw);
  assert.equal(back.info.phone, '');
  assert.equal(back.info.summary, '');
  assert.deepEqual(back.awards, [['', '比赛', '金奖']]);
}
{
  const d = cn(`# 李小明 | 软件工程师

**邮箱**：[联系我](mailto:test@example.com) | [GitHub](https://github.com/example)
手机：12345678901
## 关于我
熟悉 **Node.js**。
## 教育经历
- 示例大学 | 软件工程本科 | 2021 – 2025
## 专业技能
- **编程**：Python、C++
- 工具: Git
## 获奖经历
| 比赛 | 等级 | 年份 |
| :--- | :---: | ---: |
| 大赛 | 金奖 | 2025 |
## 项目经验
### 示例工具 | 2024.01
- 完成开发
- 部署上线
## 工作经历
### 示例公司
1. 负责项目
2. 维护文档
## 兴趣
- 音乐
- 足球
## 附加信息
支持远程办公`);
  assert.equal(d.info.name, '李小明');
  assert.equal(d.info.role, '软件工程师');
  assert.equal(d.info.email, 'test@example.com');
  assert.equal(d.info.phone, '12345678901');
  assert.equal(d.info.github, 'https://github.com/example');
  assert.equal(d.info.summary, '熟悉 Node.js。');
  assert.deepEqual(d.education, [['示例大学', '软件工程本科', '2021 – 2025']]);
  assert.deepEqual(d.skills, [['编程', 'Python、C++'], ['工具', 'Git']]);
  assert.deepEqual(d.awards, [['2025', '大赛', '金奖']]);
  assert.deepEqual(d.projects, [['示例工具', '2024.01', '完成开发\n部署上线']]);
  const custom = d.sections.filter(s => s.rows);
  assert.deepEqual(custom.map(s => s.kind), ['experience', 'list', 'text']);
  assert.deepEqual(custom[0].rows, [['示例公司', '', '负责项目\n维护文档']]);
  assert.deepEqual(custom[1].rows, [['音乐\n足球']]);
}
{
  const ext = cn('# Alex\n## Samples <!-- rs:constructor -->\n<script>alert(123)</script>');
  assert.equal(ext.sections[0].kind, 'text');
  assert.doesNotMatch(encode(ext, 'en'), /<script/i);
  assert.throws(() => cn('  '), /为空/);
  assert.throws(() => cn('<!-- empty -->\n---'), /没有识别/);
  assert.throws(() => cn('## 教育背景\n' + '- 学校\n'.repeat(501)), /500/);
  assert.throws(() => cn('## 其他\n补充信息\n'.repeat(101)), /100/);
  assert.throws(() => cn('x'.repeat(2000001)), /2 MB/);
  assert.throws(() => encode(blank(), 'cn'), /内容/);
}
console.log('Markdown round trip, privacy, manual input and limits passed.');
