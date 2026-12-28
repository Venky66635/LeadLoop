const fs=require('node:fs'),path=require('node:path');
const file=name=>path.join(__dirname,'public',name);
const read=name=>fs.readFileSync(file(name),'utf8');
const data=(name,type)=>'data:'+type+';base64,'+fs.readFileSync(file(name)).toString('base64');
const css=read('style.css').replace('inter-latin-wght-normal.woff2',()=>data('inter-latin-wght-normal.woff2','font/woff2')).replace('gym.jpg',()=>data('gym.jpg','image/jpeg'));
const js=['icons.js','core.js','sample.js','app.js'].map(read).join('\n');
const licenses=['LICENSE-lucide.txt','LICENSE-inter.txt'].map(read).join('\n');
const output=read('index.html')
 .replace(/<link rel="stylesheet"[\s\S]*?<\/head>/,()=>'<style>'+css+'</style>\n</head>')
 .replace('</body>',()=>'<script>'+js+'</script>\n<!-- Photo by Danielle Cerullo on Unsplash, CQfNt66ttZM\n'+licenses.replaceAll('--','—')+' -->\n</body>');
fs.writeFileSync(process.argv[2]||'LeadLoop-Demo.html',output);
