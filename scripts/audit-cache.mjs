import {createHash,randomUUID} from 'node:crypto'
import {readFileSync,readdirSync,mkdirSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'

const hash=value=>createHash('sha256').update(value).digest('hex')

// Language is re-run for every prompt and draft. Only reuse the numerical
// body review for identical parameters and an identical local toolchain.
export function auditVersion(root='.'){
 const files=['package.json','package-lock.json']
 for(const dir of ['src','scripts']){
  for(const name of readdirSync(join(root,dir),{recursive:true,withFileTypes:true})){
   if(name.isFile()&&(dir==='src'||/\.(mjs|js|cjs|json)$/.test(name.name)))
    files.push(join(name.parentPath,name.name))
  }
 }
 const h=createHash('sha256').update(JSON.stringify([process.versions,process.platform,process.arch]))
 for(const f of files.sort()){
  const file=f.startsWith('package')?join(root,f):f
  h.update(JSON.stringify([f,hash(readFileSync(file))]))
 }
 return h.digest('hex')
}

export function auditCache(dir,version){
 mkdirSync(dir,{recursive:true})
 const id=intent=>hash(JSON.stringify([version,Object.entries(intent).sort(([a],[b])=>a.localeCompare(b,'en'))]))
 const valid=r=>r?.issues?.length===0&&Array.isArray(r.issues)&&/^[a-f0-9]{64}$/.test(r.digest)&&Number.isInteger(r.frames)&&r.frames>0
 return {
  get(job){
   const key=id(job.intent)
   try{
    const {data,checksum}=JSON.parse(readFileSync(join(dir,key+'.json'),'utf8'))
    if(hash(data)!==checksum)return
    const row=JSON.parse(data)
    if(valid(row)&&id(row.intent)===key)return {...job,...row,intent:job.intent,uses:job.uses}
   }catch(e){
    if(e.code!=='ENOENT'&&!(e instanceof SyntaxError||e instanceof TypeError))throw e
   }
  },
  put(row){
   if(!valid(row))return
   const target=join(dir,id(row.intent)+'.json')
   const data=JSON.stringify({...row,uses:undefined})
   const tmp=target+'.'+randomUUID()
   writeFileSync(tmp,JSON.stringify({data,checksum:hash(data)}))
   renameSync(tmp,target)
  }
 }
}
