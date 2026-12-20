const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, 'src', name), 'utf8');
const example = JSON.parse(read('sample.json'));
const html = read('editor.html')
  .replace('/*DATA*/', () => 'const profiles=' + JSON.stringify(example).replaceAll('<', '\\u003c') + ';')
  .replace('/*EDITOR*/', () => read('editor.js'));
const dir = path.join(__dirname, 'dist');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'ResumeStudio.html'), html);
