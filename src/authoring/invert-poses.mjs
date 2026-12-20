import {phaseCurve} from './phase-curve.mjs'
import model from './invert-poses.json' with {type:'json'}
export const invertAt=phaseCurve(model,[100,100,100,100,100,100,100000,10000],1e-12)
