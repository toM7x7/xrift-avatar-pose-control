// Metres, motion blends and angles must match the units in train-mime.py.
import {phaseCurve} from './phase-curve.mjs'
import {signalSize} from './pulse-basis.mjs'
import model from './pulse-poses.json' with {type:'json'}
const scale=Array(signalSize).fill(100)
for(const i of [6,7,8])scale[i]=100000
for(const i of [17,20,27,30,36,41])scale[i]=10000
export const pulseAt=phaseCurve(model,scale,1e-12)
