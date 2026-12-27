// © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
// Optional. Rebuild the checked-in website and Windows assets after editing the SVGs.
// Run npm install --no-save --package-lock=false sharp, then node build-icons.cjs.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');

async function build() {
  const sizes = [16,20,24,32,40,48,64,96,128,256];
  const images = await Promise.all(sizes.map(size => {
    // The favicon has larger counters to keep the 日 legible on a 16 px grid.
    const tiny = size === 16;
    const src = path.join(__dirname, 'src', tiny ? 'app-small.svg' : 'app.svg');
    return sharp(src, { density: tiny ? 1152 : 288 }).resize(size,size).png().toBuffer();
  }));
  const directory = Buffer.alloc(6 + 16 * sizes.length);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  sizes.forEach((size,i) => {
    const entry = 6 + i * 16;
    directory[entry] = directory[entry+1] = size === 256 ? 0 : size;
    directory.writeUInt16LE(1,entry+4);
    directory.writeUInt16LE(32,entry+6);
    directory.writeUInt32LE(images[i].length,entry+8);
    directory.writeUInt32LE(offset,entry+12);
    offset += images[i].length;
  });
  fs.writeFileSync(path.join(__dirname,'src/app.ico'),Buffer.concat([directory,...images]));
  fs.writeFileSync(path.join(__dirname,'docs/icon.png'),images.at(-1));
  fs.writeFileSync(path.join(__dirname,'docs/favicon.png'),images[0]);
}
build().catch(error => {console.error(error);process.exitCode=1;});
