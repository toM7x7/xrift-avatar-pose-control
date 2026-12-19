import {phaseCurve} from './phase-curve.mjs'
import model from './jet-poses.json' with {type:'json'}

const scale=Array(37).fill(100)
for(const start of [9,23]){
 for(const i of [4,5,6])scale[start+i]=25000
 for(const i of [9,11,13])scale[start+i]=10000
}
export const jetAt=phaseCurve(model,scale)
