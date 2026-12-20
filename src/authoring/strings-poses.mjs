import {phaseCurve} from './phase-curve.mjs'
import model from './strings-poses.json' with {type:'json'}
const pos=[24000,24000,24000]
const hand=[...pos,100,100,100,100,10000]
const foot=[...pos,100]
const sample=phaseCurve(model,[100,100,100,100,100,100,...hand,...hand,...pos,
 ...foot,...foot,24000,100,100,100,100,100,24000])
export const stringAt=(key,t)=>sample(key,t<=1e-12?0:t>=1-1e-12?1:t)
