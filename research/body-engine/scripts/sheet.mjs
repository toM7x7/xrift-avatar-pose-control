// node scripts/sheet.mjs out.jpg '{"speed":1.2}' [avatar] [views] — phases of one cycle side by side
// '{"file":"walk.vrma","speed":2}' wears a finished file on the avatar instead, the way a player would.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {OUT,open} from './studio.mjs'
const VIEWS={side:{yaw:90},front:{yaw:0},back:{yaw:180},three:{yaw:40},feet:{yaw:90,d:1.5,y:.12,t:.12},top:{yaw:0,y:2.2,d:.6}}
const NAMES={human:'female004_20250310221401.vrm',neo:'toMo001.vrm',cat:'yoshida.vrm',clay:'clay'}
const jobs=[];for(let i=2;i<process.argv.length;i+=4)jobs.push(process.argv.slice(i,i+4))
mkdirSync(OUT,{recursive:true});const s=await open()
for(const [out,spec,avatar='human',views='side,front'] of jobs){
 const S=JSON.parse(spec),n=S.n??8;if(S.file)S.vrma=readFileSync(S.file).toString('base64');const r=await s.page.evaluate(a=>window.sheet(a),{avatar:NAMES[avatar],spec:S,label:S.label,views:views.split(',').map(v=>VIEWS[v]),phases:Array.from({length:n},(_,i)=>i/n)})
 writeFileSync(resolve(OUT,out),Buffer.from(r.url.split(',')[1],'base64'));console.log(out,r.w+'x'+r.h,'leg',r.leg.toFixed(3),'T',r.T.toFixed(2),'over',(r.over*1000).toFixed(1),'sole heel/tip/ball',r.foot.map(v=>v.toFixed(3)).join(' '))
}
if(s.errors.length)console.log('ERRORS',s.errors.slice(0,5));await s.close()
