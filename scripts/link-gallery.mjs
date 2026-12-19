// Select full three-beat scenes. Retain the first reading and both
// alternatives so that differences in the ending can be inspected.
import quartz from './air-quartz.json' with {type:'json'}
import {finishShots} from './finish-gallery.mjs'

export const linkedScenes=[26,27,28,29,31,32,34,35,36,37].map(i=>quartz[i])
export function linkShots(){
 return finishShots(linkedScenes)
}
