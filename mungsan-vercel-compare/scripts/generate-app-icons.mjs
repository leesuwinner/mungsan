import {readFile,mkdir} from 'node:fs/promises';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const input=await readFile(new URL('../app/icon.svg',import.meta.url));
const target=new URL('../public/app-icons/',import.meta.url);
await mkdir(target,{recursive:true});
for(const size of [192,512])await sharp(input).resize(size,size).png().toFile(fileURLToPath(new URL(`paw-${size}.png`,target)));
const mark=await sharp(input).resize(360,360).png().toBuffer();
// Keep the existing paw inside Android's maskable-icon safe area.
await sharp({create:{width:512,height:512,channels:4,background:'#196b50'}}).composite([{input:mark,gravity:'centre'}]).png().toFile(fileURLToPath(new URL('paw-maskable-512.png',target)));
console.log('Generated three app icons from the existing paw logo.');
