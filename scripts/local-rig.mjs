// Only parse embedded data. Work on a private copy in memory, leaving the
// original VRM untouched. Never transfer textures into an audit report.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LoadingManager} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {VRMLoaderPlugin,VRMUtils} from '@pixiv/three-vrm'
import {VRMAnimationLoaderPlugin,VRMLookAtQuaternionProxy} from '@pixiv/three-vrm-animation'

export async function localRig(){
 assert.ok(process.env.AIR_VRM,'Select a permitted local VRM 0.x file with AIR_VRM')
 const src=readFileSync(process.env.AIR_VRM)
 const n=src.readUInt32LE(12)
 const meta=JSON.parse(src.toString('utf8',20,20+n))
 const old=meta.extensions?.VRM
 assert.ok(old,'Requires VRM 0.x')
 delete old.meta.texture
 delete meta.images
 delete meta.samplers
 delete meta.textures
 delete old.materialProperties
 meta.materials=meta.materials?.map(({name})=>({name}))
 const json=Buffer.from(JSON.stringify(meta),'utf8')
 assert.ok(json.length<n)
 src.fill(32,20,20+n)
 json.copy(src,20)
 const manager=new LoadingManager()
 manager.setURLModifier(url=>{if(!/^(blob:|data:)/.test(url))throw Error('No external data');return url})
 const loader=new GLTFLoader(manager).register(p=>new VRMLoaderPlugin(p)).register(p=>new VRMAnimationLoaderPlugin(p))
 const unpack=bytes=>loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const {userData:{vrm}}=await unpack(src)
 VRMUtils.rotateVRM0(vrm)
 vrm.scene.updateMatrixWorld(true)
 if(vrm.lookAt){
  const proxy=new VRMLookAtQuaternionProxy(vrm.lookAt)
  proxy.name='lookAtProxy'
  vrm.scene.add(proxy)
 }
 return {vrm,unpack}
}
