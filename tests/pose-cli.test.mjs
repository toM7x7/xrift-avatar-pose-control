import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,mkdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const root=fileURLToPath(new URL('..',import.meta.url))

test('pose CLI keeps the fixed-speed warning even when both scaled reviews pass',()=>{
 const dir=mkdtempSync(join(tmpdir(),'pose-cli-'))
 try{
  mkdirSync(join(dir,'specs'))
  for(const id of ['crouch-idle','crouch-walk']){
   const spec='specs/'+id+'.v1.json'
   copyFileSync(join(root,spec),join(dir,spec))
  }
  const result=spawnSync(process.execPath,[join(root,'scripts/pose.mjs'),'crouch','--json'],{cwd:dir,encoding:'utf8'})
  assert.equal(result.status,0,result.stderr||result.stdout)
  const {scope,results:[idle,walk]}=JSON.parse(result.stdout)
  assert.equal(scope,'synthetic')
  assert.equal(idle.status,'pass')
  assert.equal(walk.status,'warn')
  assert.equal(walk.fixedSpeedMps,2)
  assert.ok(walk.driftOverLimitMm.chibi>2)
  assert.equal(walk.driftOverLimitMm.standard,undefined)
  for(const r of [idle,walk]){
   assert.deepEqual(r.scaledScores,r===walk?['9/9','9/9','8/9']:['20/20','20/20','20/20'])
   assert.ok(r.roundTripMm<.5)
   assert.equal(readFileSync(join(dir,r.file),'utf8').slice(0,4),'glTF')
   const {check}=JSON.parse(readFileSync(join(dir,r.detail),'utf8'))
   assert.equal(Object.keys(check.shapes).length,6)
   assert.ok(check.ok)
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
})
