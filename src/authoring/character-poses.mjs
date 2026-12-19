import {phaseCurve} from './phase-curve.mjs'
import model from './character-poses.json' with {type:'json'}

const scale=Array(36).fill(100)
for(const i of [0,1,2])scale[i]=30000
for(const i of [16,17,18,24,25,26,28,29,30,31,32,33,34,35])scale[i]=10000
export const characterAt=phaseCurve(model,scale)
