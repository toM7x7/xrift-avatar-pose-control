// node scripts/pack-crouch-v1.mjs — the crouch walk published today (data/crouch-walk-0.1.0.json), baked by the
// lab's own tool and packed small for the side-by-side view. Nothing in the published source is changed.
import {readFileSync,writeFileSync} from 'node:fs'
import {bakeVrma} from '../../../src/authoring/bake-vrma.mjs'
import {readVrma} from '../../../src/body/vrma.mjs'
const spec=JSON.parse(readFileSync(new URL('../data/crouch-walk-0.1.0.json',import.meta.url))),b=bakeVrma(spec),c=readVrma(new Uint8Array(b.bytes??b),{fps:120}),r=v=>+v.toFixed(5)
const pos={};for(const n of c.body.order){const {parent,offset}=c.body.bones[n];pos[n]=offset.clone();if(parent)pos[n].add(pos[parent])}
const names=c.body.order.filter(n=>c.frames[0].q[n])
writeFileSync(new URL('../viewer/assets/crouch-v1.json',import.meta.url),JSON.stringify({name:'crouch-walk '+spec.version,speed:2,duration:c.duration,rest:Object.fromEntries(Object.entries(pos).map(([k,v])=>[k,v.toArray().map(r)])),names,frames:c.frames.map(f=>[...f.hips.toArray().map(r),...names.flatMap(n=>f.q[n].toArray().map(r))])}))
console.log(names.length,'bones',c.frames.length,'frames')
