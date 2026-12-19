import {phaseCurve} from './phase-curve.mjs'
import model from './hero-poses.json' with {type:'json'}

const scale=Array(25).fill(100)
scale[20]=100000
for(const i of [14,16,21,22,23,24])scale[i]=10000
export const heroAt=phaseCurve(model,scale)
