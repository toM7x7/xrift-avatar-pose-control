// Build-time representation of the Japanese caption rankers. Vite's
// ordinary JSON loader stays in place for the lab and development.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const modelsDir=fileURLToPath(new URL('../service/',import.meta.url))
const wire='\0motion-note:'
const shared=wire+'lexicon'
const modelName=/^(?:imagination|[a-z-]+-model)\.json$/
const rows=dir=>readdirSync(dir).filter(name=>modelName.test(name)&&name!=='link-model.json')
const load=(dir,name)=>JSON.parse(readFileSync(join(dir,name),'utf8'))

// Write signed integers, small differences first. A three-character
// string can contain six UTF-16 code units (e.g. three emoji).
function packedNumbers(numbers){
 const bytes=[]
 for(const n of numbers){
  assert.ok(Number.isSafeInteger(n)&&Math.abs(n)<0x40000000)
  let value=n<0?-2*n-1:2*n
  while(value>=128){
   bytes.push(128|(value&127))
   value>>>=7
  }
  bytes.push(value)
 }
 return Buffer.from(bytes).toString('base64')
}
function dictionary(grams){
 let encoded='',prev=''
 for(const gram of grams){
  let i=0
  while(i<gram.length&&gram[i]===prev[i])i++
  const n=gram.length-i
  assert.ok(i<8&&n>=1&&n<8)
  // Keep prefix and suffix together. JSON also preserves lone
  // surrogate code units where two words share just the high half.
  encoded+=String.fromCharCode(64+(i<<3)+n)+gram.slice(i)
  prev=gram
 }
 return encoded
}

export function packLexicon(models){
 const terms=Array.from(new Set(Array.from(models.values()).flatMap(m=>m.grams))).sort()
 const index=new Map(terms.map((t,i)=>[t,i]))
 const packed=new Map()
 for(const [name,model] of models){
  const {grams,scale,detail,...rest}=model
  const ids=grams.map(g=>index.get(g))
  const deltas=ids.map((id,i)=>id-(ids[i-1]??0))
  const raw=Buffer.from(scale,'base64')
  assert.ok(model.order===undefined||model.order===2,name+' unknown token layout')
  const vectors=(model.vocabSize??model.tokens.length)*(1+(model.order??0))
  assert.equal(raw.length,2*(vectors+grams.length),name)
  if(model.order===2)assert.equal(Buffer.from(model.weights,'base64').length,
   (vectors+grams.length)*Math.ceil(model.bias.length/2),name+' ordered weights')
  // Adjacent magnitudes have many more equal high bytes than low bytes.
  const halves=Buffer.allocUnsafe(raw.length)
  for(let i=0;i<raw.length/2;i++){
   halves[i]=raw[2*i+1]
   halves[i+raw.length/2]=raw[2*i]
  }
  const body={fields:rest,indices:packedNumbers(deltas),magnitudes:halves.toString('base64')}
  if(detail){
   const nums=detail.flat().map(v=>{
    const n=Math.round(v*1e7)
    assert.equal(n/1e7,v)
    return n
   })
   assert.ok(detail.every(row=>row.length===model.bias.length))
   body.deltas=packedNumbers(nums)
  }
  packed.set(name,body)
 }
 return {dictionary:dictionary(terms),packed}
}

export function languageBundle(dir=modelsDir){
 const files=new Map(rows(dir).map(n=>[n,load(dir,n)]))
 return packLexicon(files)
}

export function compactLanguage(){
 let dir,bundle
 return {
  name:'motion-note-language',enforce:'pre',apply:'build',
  configResolved(config){dir=config.root},
  buildStart(){bundle=undefined},
  resolveId(id,importer){
   if(id===shared)return id
   if(!importer||!id.startsWith('./')||dirname(importer).replaceAll('\\','/')!==dir.replaceAll('\\','/'))return
   const name=id.slice(2)
   if(!modelName.test(name)||name==='link-model.json')return
   return {id:wire+name+'.mjs',attributes:{},moduleSideEffects:false}
  },
  load(id){
   if(!id.startsWith(wire))return
   if(!bundle){
    for(const name of rows(dir))this.addWatchFile(join(dir,name))
    bundle=languageBundle(dir)
   }
   const runtime=JSON.stringify(join(dir,'lexicon.mjs').replaceAll('\\','/'))
   if(id===shared){
    return 'import {readDictionary} from '+runtime+';export default readDictionary('+JSON.stringify(bundle.dictionary)+')'
   }
   const model=bundle.packed.get(basename(id.slice(wire.length),'.mjs'))
   assert.ok(model,id)
   return 'import terms from '+JSON.stringify(shared)+';import {unpackLexicon} from '+runtime+
    ';export default unpackLexicon(terms,'+JSON.stringify(model)+')'
  }
 }
}
