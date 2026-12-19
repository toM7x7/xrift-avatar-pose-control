import {phaseCurve} from './phase-curve.mjs'
import model from './sky-poses.json' with {type:'json'}

const scale=Array(27).fill(100)
for(const i of [10,11,12,19,20,21])scale[i]=14000
for(const i of [24,25,26])scale[i]=10000
export const skyAt=phaseCurve(model,scale)
