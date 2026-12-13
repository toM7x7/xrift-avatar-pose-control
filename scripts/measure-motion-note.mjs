import {readRequest} from '../service/request.mjs'
import {describe} from '../service/draft.mjs'
import {adjustmentFields} from '../service/controls.mjs'
import {probes,fresh,novel} from '../scripts/audit-stories.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const dir=process.argv[2]??'artifacts/motion-note-pages/assets'
for(const file of readdirSync(dir).filter(x=>x.endsWith('.js'))){
 const buf=readFileSync(dir+'/'+file)
 console.log(file,'bytes',buf.length,'gzip',gzipSync(buf).length)
}
const intents=[...probes,...fresh,...novel].map(([s])=>readRequest(s).intent).filter(Boolean)
function format(){return intents.map(x=>[describe(x),adjustmentFields(x)])}
console.log(intents.length,createHash('sha256').update(JSON.stringify(format())).digest('hex'))
let times=[]
for(let i=0;i<13;i++){
 let start=performance.now()
 for(let j=0;j<20;j++)format()
 times.push(performance.now()-start)
}
console.log('median ms per 20 batches', times.sort((a,b)=>a-b)[6])
