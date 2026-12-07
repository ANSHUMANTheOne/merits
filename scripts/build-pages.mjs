import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const output=path.join(root,'docs');
const service='https://anshuman-personal-archive.stripedpark4.chatgpt.site';
if(path.dirname(output)!==root||path.basename(output)!=='docs')throw Error('Unsafe output directory');
fs.rmSync(output,{recursive:true,force:true});
fs.cpSync(path.join(root,'site'),output,{recursive:true});
for(const file of fs.readdirSync(output).filter(x=>x.endsWith('.html')&&x!=='admin.html')){
  let html=fs.readFileSync(path.join(output,file),'utf8');
  // Local seed content keeps the public pages usable if the editor service is unavailable.
  html=html.replace(/(<script src="archive-data\.js"[^>]*><\/script>)/,'$1<script src="'+service+'/archive-data.js" defer></script>');
  html=html.replace('src="cms-data.js"','src="'+service+'/cms-data.js"');
  html=html.replace('</head>','<link rel="canonical" href="https://anshumantheone.github.io/merits/'+(file==='index.html'?'':file)+'"></head>');
  fs.writeFileSync(path.join(output,file),html);
}
fs.writeFileSync(path.join(output,'admin.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Merits — Editor</title><meta http-equiv="refresh" content="0;url='+service+'/admin"><p><a href="'+service+'/admin">Open the protected Merits editor</a></p></html>');
for(const file of ['admin.js','admin.css'])fs.rmSync(path.join(output,file),{force:true});
fs.writeFileSync(path.join(output,'.nojekyll'),'');
console.log('Built GitHub Pages files in docs/ for /merits/.');
