import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import model from '../src/authoring/masters-v1.json' with {type:'json'}
import {packTracks} from '../scripts/pack-tracks.mjs'
import {trackChannels} from '../src/authoring/track-channels.mjs'

test('browser splines reproduce every master channel exactly and decode just once',()=>{
 const packed=JSON.parse(JSON.stringify(packTracks(model.tracks)))
 for(const [id,track] of Object.entries(model.tracks)){
  const copy=trackChannels(packed[id])
  assert.deepEqual(copy,track.channels,id)
  assert.equal(copy,trackChannels(packed[id]))
  assert.equal(trackChannels(track),track.channels)
 }
 const size=x=>gzipSync(JSON.stringify(x)).length
 assert.ok(size(packed)<size(model.tracks)*.45)
})
test('a truncated track is rejected before interpolation',()=>{
 for(const channel of ['gA==','AA=='])assert.throws(()=>trackChannels({packed:true,count:12,channels:[channel]}))
})
