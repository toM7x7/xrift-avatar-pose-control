// Compare structural metadata and every binary sample. Chrome and Node
// may differ by machine epsilon in channels near zero.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

function binary(buffer){
 const end=buffer.readUInt32LE(12)+20
 assert.equal(buffer.toString('utf8',0,4),'glTF')
 assert.equal(buffer.readUInt32LE(8),buffer.length)
 return [JSON.parse(buffer.toString('utf8',20,end)),new Float32Array(buffer.buffer,buffer.byteOffset+end+8,(buffer.length-end-8)/4)]
}
const digest=buf=>createHash('sha256').update(buf).digest('hex')
export function verifyPhotos(path,index,entry,expected,bytes,epsilon=1e-7){
 const tag=String(index+1).padStart(2,0)
 assert.deepEqual(entry.intent,expected.intent)
 assert.deepEqual(entry.times.map(t=>t.time),expected.seconds)
 const browser=read(path+tag+'.vrma')
 assert.equal(digest(browser),entry.digest)
 const cli=Buffer.from(bytes)
 let maxDelta=0,images=0
 const [a,x]=binary(cli),[b,y]=binary(browser)
 assert.deepEqual(a,b)
 assert.equal(x.length,y.length)
 for(let k=0;k<x.length;k++)maxDelta=Math.max(maxDelta,Math.abs(x[k]-y[k]))
 for(let k=1;k<=entry.times.length;k++)for(const angle of [0,35,90]){
  assert.ok(read(path+tag+'-'+String(k).padStart(2,'0')+'-'+angle+'.png').length>1000)
  images++
 }
 assert.ok(maxDelta<epsilon,'maximum sample difference '+maxDelta)
 return {maxDelta,images}
}
