import {phaseCurve} from './phase-curve.mjs'
import model from './gravity-poses.json' with {type:'json'}
const scale=Array(14).fill(100)
scale[1]=10000
scale[3]=100000
export const gravityAt=phaseCurve(model,scale)
