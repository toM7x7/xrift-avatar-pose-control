import {phaseCurve} from './phase-curve.mjs'
import model from './comeback-poses.json' with {type:'json'}
const hand=[24000,24000,24000,100,100,100,100,10000]
const sample=phaseCurve(model,[100,100,100,100,100,100,...hand,...hand,24000,24000,24000,10000])
export const comebackAt=(key,t)=>sample(key,t<=1e-12?0:t>=1-1e-12?1:t)
