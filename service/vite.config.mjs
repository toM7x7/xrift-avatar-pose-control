// Strip the original lab-only teachers from both the editor and its baking worker.
// Only the attribution is public. Model weights are for offline preparation.
import {copyFileSync} from 'node:fs'
import {join} from 'node:path'
export default {publicDir:false,plugins:[{
 name:'motion-note-notices',
 writeBundle({dir}){copyFileSync(new URL('./public/ai-notices.txt',import.meta.url),join(dir,'ai-notices.txt'))},
 configureServer(server){
  server.middlewares.use('/ai-notices.txt',(_req,res)=>{res.writeHead(302,{Location:'/public/ai-notices.txt'});res.end()})
 }
}],define:{__MOTION_NOTE_ONLY__:'true'}}
