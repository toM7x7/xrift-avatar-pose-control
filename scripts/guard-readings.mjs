// Keep today's reading of every past test sentence, then show what a change did to them.
// node scripts/guard-readings.mjs save <dir> [--shard=0/4]   ·   node scripts/guard-readings.mjs diff <dir> [--shard=0/4]
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {readRequest} from '../service/request.mjs'
import {moments,misses} from './meaning.mjs'
import {pulseDefaults} from './pulse-expected.mjs'
import {strideDefaults} from './stride-expected.mjs'
import {forbidden} from './forbidden.mjs'
const [mode,dir]=process.argv.slice(2),[k,n]=(process.argv.find(a=>a.startsWith('--shard='))?.slice(8)??'0/1').split('/').map(Number)
const cases=[],seen=new Set()
for(const f of readdirSync('scripts').filter(f=>/^air-.*\.json$/.test(f)).sort()){
 const d=JSON.parse(readFileSync('scripts/'+f,'utf8'));if(!Array.isArray(d))continue
 for(const c of d)if(Array.isArray(c)&&typeof c[1]==='string'&&typeof c[2]==='string'&&!seen.has(c[1])){seen.add(c[1]);cases.push([f,...c])}
}
const mine=cases.filter((_,i)=>i%n===k),file=join(dir,`readings-${k}-${n}.json`),strip=i=>i?JSON.stringify(Object.entries(i).filter(([,v])=>v!==null).sort()):'null'
const exact=(i,plan,c={})=>plan.startsWith('!')?null:!!i&&i.plan===plan&&Object.entries(pulseDefaults(plan,strideDefaults(plan,c))).every(([k,v])=>(i[k]??null)===v)
if(mode==='save'){mkdirSync(dir,{recursive:true});writeFileSync(file,JSON.stringify(mine.map(c=>readRequest(c[2]).intent??null)));console.log('saved',mine.length)}
else{
 const old=JSON.parse(readFileSync(file)),t={same:0,better:0,worse:0,neutral:0}
 mine.forEach(([f,,text,plan,c],j)=>{const a=old[j],b=readRequest(text).intent??null;if(strip(a)===strip(b)){t.same++;return}
  if(plan.startsWith('!')){
   const x=!forbidden(plan,a),y=!forbidden(plan,b),kind=x===y?'neutral':y?'better':'worse';t[kind]++
   if(kind==='worse')console.log(kind,f,text,'\n   want',plan,'\n   was ',strip(a),'\n   now ',strip(b));return
  }
  // An older answer that was right may be replaced by another that says the same; only a changed meaning is worse.
  const want={motion:'routine',plan,...Object.fromEntries(Object.entries(c??{}).filter(([,v])=>v!==null))},test={steps:moments(want).map(s=>[...s])}
  // An extra scene nobody asked for is a change, too.
  const scenes=i=>(i?.plan??'').split('-').length,fits=i=>exact(i,plan,c)||!!i&&!misses(i,test)&&scenes(i)<=scenes(want)&&Object.entries(c??{}).every(([k,v])=>v===null||!(k in i)||i[k]===v),x=fits(a),y=fits(b),kind=x===y?'neutral':y?'better':'worse';t[kind]++
  if(kind==='worse')console.log(kind,f,text,'\n   want',plan,JSON.stringify(c??{}),'\n   was ',a&&strip(a),'\n   now ',b&&strip(b))})
 console.log(k,JSON.stringify(t))
}
