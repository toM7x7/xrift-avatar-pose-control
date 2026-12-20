// This model reads a fragment, not the whole story. Use its own
// independently written event pairs; no scored sentences or requests.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import families from './episode-stories.json' with {type:'json'}
import {episodeFeatures} from '../service/episode-features.mjs'
const text=families.flatMap(([key,...examples])=>{
 assert.ok(['rise','fall','ground'].includes(key))
 assert.equal(examples.length,4)
 return examples.map(s=>s.normalize('NFKC').toLowerCase().trim())
})
assert.equal(new Set(text).size,text.length)
// Opposite directions of affect, no fabricated poses. They are used
// as scalar targets, never passed to the animation solver.
const packet={task:'episode',families,negatives:[],definitions:{},
 trajectories:{rise:[[1]],fall:[[-1]]},features:text.map(episodeFeatures)}
mkdirSync('artifacts/air',{recursive:true})
writeFileSync('artifacts/air/approved-episode.json',JSON.stringify(packet))
console.log('events',families.length,text.length)
