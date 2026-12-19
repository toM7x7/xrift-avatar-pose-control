import model from './bump-poses.json' with {type:'json'}
import {phaseCurve} from './phase-curve.mjs'

const scale=Array.from({length:26},(_,i)=>i>=23?1e5:[0,7,12,13,18,19,22].includes(i)?1e4:100)
export const bumpAt=phaseCurve(model,scale)
