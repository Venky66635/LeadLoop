'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const esbuild=require('esbuild');
const dist=path.resolve(__dirname,'dist');
const assets=path.join(dist,'assets');
fs.mkdirSync(assets,{recursive:true});
const manifest={};
function add(file,data){
 fs.writeFileSync(path.join(assets,file),data);
 const hash=createHash('sha256').update(file).update(data).digest('hex').slice(0,32);
 manifest['/'+file]={hash,size:Buffer.byteLength(data)};
}
const client=path.resolve(__dirname,'../public');
const html=fs.readFileSync(path.join(client,'index.html'),'utf8')
 .replace('<html lang="en">','<html lang="en" data-hosted>')
 .replace('<script defer src="/app.js">','<script defer src="/sample.js"></script>\n<script defer src="/app.js">');
add('index.html',html);
for(const name of ['app.js','style.css','icons.js','sample.js','core.js','gym.jpg','inter-latin-wght-normal.woff2','firebase.bundle.js','LICENSE-lucide.txt','LICENSE-inter.txt']){
 add(name,fs.readFileSync(path.join(client,name)));
}
fs.writeFileSync(path.join(dist,'manifest.json'),JSON.stringify(manifest));
esbuild.buildSync({entryPoints:[path.join(__dirname,'worker.mjs')],outfile:path.join(dist,'worker.js'),
 platform:'browser',format:'esm',bundle:true,target:'es2022',minify:true,legalComments:'inline'});
console.log('Worker built with',Object.keys(manifest).length,'public assets');
