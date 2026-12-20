import {phaseCurve} from './phase-curve.mjs'
import model from './balance-poses.json' with {type:'json'}
const scale=Array(24).fill(100)
scale.fill(100000,0,3)
scale.fill(10000,22)
export const balanceAt=phaseCurve(model,scale,1e-12)
