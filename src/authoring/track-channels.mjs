// Build-time signed varints of successive differences. Decode a motion
// once, on demand. The lab reads the original arrays directly.
export const differenceOrder=5
const decoded=new WeakMap()
function unpack(value,count){
 if(typeof value!=='string')return value
 const bytes=atob(value),out=[]
 let factor=1,n=0
 for(let i=0;i<bytes.length;i++){
  const byte=bytes.charCodeAt(i)
  n+=(byte&127)*factor
  if(byte&128){factor*=128;continue}
  out.push(n%2?-(n+1)/2:n/2)
  factor=1
  n=0
 }
 if(factor!==1||out.length!==count)throw Error('モーションのデータが壊れています')
 for(let k=0;k<differenceOrder;k++)for(let i=1;i<count;i++)out[i]+=out[i-1]
 return out
}
export function trackChannels(track){
 if(!track.packed)return track.channels
 if(!decoded.has(track))decoded.set(track,track.channels.map(c=>unpack(c,track.count)))
 return decoded.get(track)
}
