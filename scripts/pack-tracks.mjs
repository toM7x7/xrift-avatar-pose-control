// Fitted splines vary smoothly even when the absolute joint angles are
// large. Five differences left the fewest compressed bytes for these 110
// tracks (tested orders 0..6). All arithmetic stays in exact integer range.
import {differenceOrder,trackChannels} from '../src/authoring/track-channels.mjs'
import assert from 'node:assert/strict'

function pack(channel){
 if(!Array.isArray(channel))return channel
 let d=channel
 for(let k=0;k<differenceOrder;k++)d=d.map((x,i)=>i?x-d[i-1]:x)
 const bytes=[]
 for(const x of d){
  let n=x<0?-2*x-1:2*x
  assert.ok(Number.isSafeInteger(n))
  while(n>=128){
   bytes.push(128+n%128)
   n=Math.floor(n/128)
  }
  bytes.push(n)
 }
 return Buffer.from(bytes).toString('base64')
}

export function packTracks(tracks){
 return Object.fromEntries(Object.entries(tracks).map(([id,track])=>{
  const packed={...track,packed:true,channels:track.channels.map(pack)}
  assert.deepEqual(trackChannels(packed),track.channels,id)
  return [id,packed]
 }))
}
