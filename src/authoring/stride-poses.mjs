// The 41 channels use the same units as train-mime.py. Keep metres
// separate from degrees, and the two IK blends dimensionless.
import {phaseCurve} from './phase-curve.mjs'
import model from './stride-poses.json' with {type:'json'}
const scale=Array(41).fill(100)
for(const i of [6,7,8,16,17,18,28,29,30])scale[i]=24000
for(const i of [22,34])scale[i]=10000
export const strideAt=phaseCurve(model,scale,1e-12)
