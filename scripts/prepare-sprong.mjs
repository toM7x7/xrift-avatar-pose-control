// node scripts/prepare-sprong.mjs before build:service or build:pages.
// Node 22+, plus tar only when extracting a fresh runtime release.
// Both distributions are Apache 2.0. Do not include the unlicensed demo media.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

const scratch=new URL('../artifacts/sprong/',import.meta.url)
const destination=new URL('../service/public/sprong/',import.meta.url)
const hf='https://huggingface.co/SegerEnd/SprongMotion-14M/resolve/f1c84bf0819fc408fd27187c3ecfd323e3e9412c/'
const release='sprongmotion-1.1.0-wasm'
const archiveUrl='https://github.com/SegerEnd/sprongmotion-runtime/releases/download/v1.1.0/'+release+'.tar.gz'
const archiveHash='6180df70df1ab31c28d940707d496a12e7a8ea2f272f6832e768c8b61c8f9e84'
const apache='cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'
const model=[
 ['model.gguf','sprong.gguf','SprongMotion-14M-v1.0-Q8_0.gguf','68fbd311a0d7d75f60508b35254171583c85880e7e124140457b57ac84c5de9d'],
 ['model-LICENSE.txt','model-LICENSE','LICENSE',apache],
 ['model-NOTICE.txt','model-NOTICE','NOTICE','7f1b053b62bfe19a161e53922d024374c683fac58226f970f555d15009a4b447']
]
const runtime=[
 ['runtime.wasm','sprongmotion.wasm','27f94f3ea9779a73fa2fd72fd028a49d6064cafb20ccf1266af9bf3195179676'],
 ['runtime-LICENSE.txt','LICENSE',apache],
 ['runtime-NOTICE.txt','NOTICE','aea5424376922c2262118b33e5d3470c3d2ba02da84498c4784ad2738f0c7017']
]

function verify(data,hash,name){
 if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('SHA-256 mismatch for '+name)
 return data
}
async function cached(url,hash){
 try{return verify(await readFile(url),hash,url.pathname)}
 catch(e){if(e.code!=='ENOENT')throw e}
}
async function download(url,hash){
 const response=await fetch(url,{signal:AbortSignal.timeout(180000)})
 if(!response.ok)throw Error('HTTP '+response.status+' fetching '+url)
 return verify(Buffer.from(await response.arrayBuffer()),hash,url)
}

// Stage all six verified files in memory before changing the public directory.
const assets=new Map()
for(const [name,local,remote,hash] of model){
 const data=await cached(new URL(name,destination),hash)??await cached(new URL(local,scratch),hash)??await download(hf+remote,hash)
 assets.set(name,data)
}
let archive
for(const [name,member,hash] of runtime){
 const path=release+'/'+member
 let data=await cached(new URL(name,destination),hash)??await cached(new URL(path,scratch),hash)
 if(!data){
  archive??=await cached(new URL('runtime.tgz',scratch),archiveHash)??await download(archiveUrl,archiveHash)
  data=verify(execFileSync('tar',['-xzOf','-',path],{input:archive,windowsHide:true}),hash,path)
 }
 assets.set(name,data)
}
await mkdir(destination,{recursive:true})
for(const [name,data] of assets){
 const url=new URL(name,destination)
 if(!await cached(url,createHash('sha256').update(data).digest('hex')))await writeFile(url,data,{flag:'wx'})
 console.log(name,data.length,'bytes verified')
}
