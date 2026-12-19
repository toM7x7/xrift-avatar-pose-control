import {phaseCurve} from './phase-curve.mjs'
import model from './waltz-poses.json' with {type:'json'}

const scale=Array(20).fill(100)
for(const i of [5,6,15,16,17,18,19])scale[i]=100000
scale.fill(10000,0,5)
export const waltzAt=phaseCurve(model,scale)
