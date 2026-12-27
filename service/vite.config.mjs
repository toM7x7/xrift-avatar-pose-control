// Strip the original lab-only teachers from both the editor and its baking worker.
// Only the attribution is public. Model weights are for offline preparation.
import {copyFileSync,readFileSync} from 'node:fs'
import {packTracks} from '../scripts/pack-tracks.mjs'
import {compactLanguage} from '../scripts/pack-lexicon.mjs'
import {join} from 'node:path'
// Vite tree-shakes the classifier and spline tables independently. Pack
// only the numeric splines used by the browser worker. Keep the lab, source
// artifacts, and the classifier weights on the main thread untouched.
const compactMasters=()=>({
 name:'motion-note-tracks',enforce:'pre',apply:'build',
 load(id){
  if(!id.endsWith('/src/authoring/masters-v1.json'))return
  const model=JSON.parse(readFileSync(id,'utf8'))
  return JSON.stringify({...model,tracks:packTracks(model.tracks)})
 }
})
// Keep the long-lived, content-hashed tables out of the entry module.
// A UI or animation patch can reuse them without re-fetching megabytes.
// Only static imports. Typing during initialization still works offline
// with the optional loopback server (its allowlist mirrors these names).
function manualChunks(id){
 if(id.startsWith('\0motion-note:')||id.endsWith('/service/lexicon.mjs'))return 'note-language'
 if(id.includes('/node_modules/three/')||id.includes('/node_modules/@pixiv/'))return 'note-avatar'
 if(id.endsWith('.json')&&id.includes('/service/')&&!id.endsWith('/nuance-rank.v1.json'))return 'note-tables'
}
export default {publicDir:false,build:{rollupOptions:{output:{manualChunks}}},worker:{plugins:()=>[compactMasters()]},plugins:[compactLanguage(),{
 name:'motion-note-notices',
 writeBundle({dir}){copyFileSync(new URL('./public/ai-notices.txt',import.meta.url),join(dir,'ai-notices.txt'))},
 configureServer(server){
  server.middlewares.use('/ai-notices.txt',(_req,res)=>{res.writeHead(302,{Location:'/public/ai-notices.txt'});res.end()})
 }
}],define:{__MOTION_NOTE_ONLY__:'true'}}
