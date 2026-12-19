// Accept only the dense, unstrided float channels produced by bakeVrma.
// No caller-provided buffer, including a Node Buffer, is ever mutated.
export function denseVrmaCopy(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<28)return
 const out=new Uint8Array(bytes)
 const data=new DataView(out.buffer)
 const word=i=>data.getUint32(i,true)
 if(word(0)!==0x46546c67||word(4)!==2||word(8)!==out.length||word(16)!==0x4e4f534a)return
 const length=word(12)
 if(length%4||length+28>out.length)return
 if(word(24+length)!==0x004e4942)return
 const doc=JSON.parse(new TextDecoder().decode(out.subarray(20,20+length)))
 const bones=doc.extensions?.VRMC_vrm_animation?.humanoid?.humanBones
 const animation=doc.animations?.[0]
 const basis=doc.nodes?.[bones?.hips?.node]?.translation?.[1]
 if(!animation||!(basis>0))return
 function channel(name,path,count){
  const size=path==='rotation'?4:3
  const node=bones?.[name]?.node
  const channel=animation.channels.find(c=>c.target.node===node&&c.target.path===path)
  if(!channel)return
  const sampler=animation.samplers[channel.sampler]
  const a=doc.accessors[sampler.output],v=doc.bufferViews[a.bufferView]
  if(sampler.interpolation!=='LINEAR'||a.type!=='VEC'+size||a.componentType!==5126||
    a.count!==count||a.sparse||a.min||a.max||v.buffer!==0||v.byteStride||v.byteLength!==count*4*size)return
  const offset=28+length+(v.byteOffset??0)+(a.byteOffset??0)
  if(offset%4||offset<28+length||offset+4*size*count>out.length)return
  return new Float32Array(out.buffer,offset,count*size)
 }
 return {out,basis,channel}
}
