// Score sentences by what the movement says, and name why each miss failed.
// node scripts/study-meaning.mjs <file.json> [...] [--brief] [--out=report.json]
// node scripts/study-meaning.mjs --legacy=lagoon,tide   (older one-answer sets, read as meanings)
import {readFileSync,writeFileSync} from 'node:fs'
import {readRequest} from '../service/request.mjs'
import {moments,misses,lostSettings} from './meaning.mjs'
const args=process.argv.slice(2),brief=args.includes('--brief'),legacy=args.find(a=>a.startsWith('--legacy='))?.slice(9).split(','),out=args.find(a=>a.startsWith('--out='))?.slice(6)
const load=p=>JSON.parse(readFileSync(p,'utf8')),show=i=>i?(i.plan??i.motion)+' '+JSON.stringify(Object.fromEntries(Object.entries(i).filter(([k])=>!['motion','plan'].includes(k)))):'—'
const sets=[...args.filter(a=>!a.startsWith('--')).map(p=>[p.split(/[\\/]/).pop(),load(p)]),
 ...(legacy??[]).map(n=>[n,load(`scripts/air-${n}.json`).filter(c=>!c[2].startsWith('!')).map(([,text,plan,c={}])=>{
  const want={motion:'routine',plan,...Object.fromEntries(Object.entries(c).filter(([,v])=>v!==null))}
  return {text,steps:moments(want).map(s=>[...s]),want}})])]
const all=[]
for(const [name,cases] of sets){
 const why={};let ok=0,any=0
 for(const t of cases){
  const r=readRequest(t.text),miss=misses(r.intent,t),alt=!miss||(r.takes??[]).some(k=>!misses(k.intent,t))
  if(!miss)ok++;else{why[miss]=(why[miss]??0)+1;if(!brief)console.log(miss.padEnd(6,'　'),t.text,'\n    期待',t.none?'作らない':t.steps.map(e=>e.join('/')).join(' → '),t.set?JSON.stringify(t.set):'',' 結果',show(r.intent),miss==='指定落ち'?JSON.stringify(lostSettings(r.intent,t.set)):'',alt?'（別案は合う）':'')}
  if(alt)any++
  all.push({name,text:t.text,miss,alt,intent:r.intent})
 }
 console.log(`${name}: ${ok}/${cases.length} (${Math.round(ok/cases.length*100)}%)  別案まで ${any}  外れ`,JSON.stringify(why))
}
if(out)writeFileSync(out,JSON.stringify(all,null,1)+'\n')
