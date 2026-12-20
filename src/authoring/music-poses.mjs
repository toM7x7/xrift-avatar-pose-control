import {phaseCurve} from './phase-curve.mjs'
import model from './music-poses.json' with {type:'json'}

const scale=Array(28).fill(100)
scale.fill(10000,0,9)
scale.fill(45000,10,13)
scale.fill(45000,22)
export const musicAt=phaseCurve(model,scale)
