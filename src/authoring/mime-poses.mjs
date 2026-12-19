import model from './mime-poses.json' with {type:'json'}
import {phaseCurve} from './phase-curve.mjs'

const sample=phaseCurve(model,Array.from({length:29},(_,i)=>[16,17,18,24,25,26,28].includes(i)?1e4:100))
export function mimeAt(key,t){
 const values=sample(key,t)
 // Restore a perfectly fixed target across the whole contact plateau.
 values[28]=Math.min(1,Math.max(0,values[28]/.998))
 return values
}
