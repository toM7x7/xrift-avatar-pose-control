import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readdirSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {auditCache,auditVersion} from '../scripts/audit-cache.mjs'

test('audit reuse refreshes provenance, rejects changes, warnings and damaged files',t=>{
 const root=mkdtempSync(join(tmpdir(),'motion-audit-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const cache=auditCache(root,'a')
 const job={intent:{motion:'routine',plan:'jump'},uses:[['new',1,0]]}
 const row={...job,uses:[],digest:'a'.repeat(64),frames:20,issues:[]}
 cache.put({...row,issues:['warning']})
 assert.equal(cache.get(job),undefined)
 cache.put(row)
 assert.deepEqual(cache.get(job),{...row,...job})
 assert.equal(JSON.stringify(cache.get(job)),JSON.stringify({...row,...job}))
 assert.equal(cache.get({...job,intent:{...job.intent,beats1:'2'}}),undefined)
 assert.equal(auditCache(root,'b').get(job),undefined)
 writeFileSync(join(root,readdirSync(root)[0]),'{')
 assert.equal(cache.get(job),undefined)
 cache.put(row)
 assert.equal(cache.get(job).frames,20)
 for(const dir of ['src','scripts'])mkdirSync(join(root,dir))
 for(const f of ['package.json','package-lock.json','src/a.mjs'])writeFileSync(join(root,f),'a')
 const v=auditVersion(root)
 writeFileSync(join(root,'src/a.mjs'),'b')
 assert.notEqual(v,auditVersion(root))
})
