// node scripts/nuance-data.mjs prepare <out> | pack <out> [<model>]
// Keep the dictionary on this machine. CPU training sees feature numbers only.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {evidence,foldText} from '../service/nuance-features.mjs'

const [mode,out,file]=process.argv.slice(2).filter(a=>!a.startsWith('--'))
const read=path=>readFileSync(path,'utf8').replace(/\r/g,'')
const hash=s=>createHash('sha256').update(s).digest('hex')
const classes=[],features=new Map(),kind=[],x=[],y=[],folds=[],seen=new Set()
const add=process.argv.includes('--contrast')
const contrast=add?Object.fromEntries(read('research/nuance/contrast.txt').trim().split('# ').slice(1).map(c=>{
 const [key,...lines]=c.trim().split('\n')
 assert.equal(lines.length,12)
 return [key,lines]
})):{}
const families=add?48:36
const collection=read('research/nuance/scenes.txt').trim().split('# ').slice(1).flatMap(c=>{
 const [key,...lines]=c.trim().split('\n')
 return ['# '+key,...lines,...(contrast[key]??[])]
})
let family=0
for(const line of collection){
 if(line.startsWith('# ')){
  assert.equal(family,classes.length?families:0)
  classes.push(line.slice(2))
  family=0
  continue
 }
 const phrases=line.split('|')
 assert.equal(phrases.length,4)
 for(const text of phrases){
  assert(text&&!seen.has(foldText(text)),text)
  seen.add(foldText(text))
  const row=[]
  for(const [word,w] of evidence(text,add)){
   if(!features.has(word)){
    features.set(word,features.size)
    kind.push(word.startsWith('#')?0:word.length)
   }
   row.push([features.get(word),w])
  }
  x.push(row)
  y.push(classes.length-1)
  folds.push(family%6)
 }
 family++
}
assert.equal(family,families)
const numeric=JSON.stringify({classes:classes.length,x,y,folds,kind})
assert(/^[0-9.,:"a-z{}[\]\-]+$/.test(numeric))
const script='NUMERIC='+numeric+'\n'+read('scripts/train-nuance.py')
const id=hash(script)
if(mode==='prepare'&&out){
 mkdirSync(out,{recursive:true})
 writeFileSync(out+'/train.py',script)
 console.log('sha256',id,'examples',x.length,'features',features.size)
}else if(mode==='pack'&&out){
 assert.equal(hash(read(out+'/train.py')),id,'data or trainer changed')
 const {rows,trials,flips,best,keep,scale,gain,weights}=JSON.parse(read(out+'/nuance-export.json'))
 assert.equal(rows,x.length)
 assert(keep.length===weights.length&&keep.length===scale.length)
 const terms=[...features.keys()]
 const data=Buffer.alloc(keep.length*(classes.length+2))
 let offset=0
 for(const [i,k] of keep.entries()){
  assert(terms[k]&&scale[i]>0&&weights[i].length===classes.length)
  offset=data.writeUInt16LE(scale[i],offset)
  for(const w of weights[i])offset=data.writeInt8(w,offset)
 }
 const model=JSON.stringify({v:add?2:1,classes,gain,terms:keep.map(k=>terms[k]).join(' '),data:data.toString('base64')})+'\n'
 writeFileSync(file??(out+'/model.json'),model)
 console.log({sha:hash(model),size:Buffer.byteLength(model),terms:keep.length,flips,baseline:trials[0].first,best})
}else throw Error('prepare or pack, and an output directory, required')
