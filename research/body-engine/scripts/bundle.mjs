// node scripts/bundle.mjs — the viewer as one HTML file that opens from disk, without a server.
import {build} from 'vite'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {OUT} from './studio.mjs'
const root=fileURLToPath(new URL('../viewer/',import.meta.url)),r=await build({root,configFile:false,logLevel:'warn',build:{write:false,assetsInlineLimit:1e9,cssCodeSplit:false,modulePreload:false,rollupOptions:{input:resolve(root,'index.html'),output:{inlineDynamicImports:true}}}})
const files=(Array.isArray(r)?r[0]:r).output,text=f=>typeof f.source==='string'?f.source:Buffer.from(f.source??'').toString('utf8')
let html=text(files.find(f=>f.fileName.endsWith('.html')));const left=[]
for(const f of files){if(f.fileName.endsWith('.html'))continue
 if(f.fileName.endsWith('.css'))html=html.replace(/<link rel="stylesheet"[^>]*>/,()=>`<style>${text(f)}</style>`)
 else if(f.type==='chunk'){html=html.replace(/<script type="module"[^>]*><\/script>/,'');html=html.replace('</body>',()=>`<script type="module">${f.code.replaceAll('</script','<\\/script')}</script></body>`)}
 else left.push(f.fileName)}
mkdirSync(OUT,{recursive:true});const out=resolve(OUT,'body-engine.html');writeFileSync(out,html);console.log(out,(html.length/1e6).toFixed(2)+' MB',left.length?'NOT INLINED '+left:'')
