import type {AuthoringRig,PoseFrame} from './types.d.mts'
import type {IdleClip} from './idle.d.mts'
/** In-place walk cycle. speed m/s on the 1.65 m reference figure; distances in body metres; angles in degrees. */
export interface GaitSpec{speed?:number;stance?:number;lift?:number;toeOff?:number;bob?:number;sway?:number;pelvisYaw?:number;torsoYaw?:number;armSwing?:number}
export interface GaitParams{speed:number;stance:number;lift:number;toeOff:number;bob:number;sway:number;pelvisYaw:number;torsoYaw:number;armSwing:number}
export function gaitParams(clip:IdleClip):GaitParams
/** One foot at cycle phase u (0 = the front foot touches down). */
export function footAt(u:number,p:GaitParams,duration:number):{z:number;lift:number;heel:number;phase:'stance'|'swing'}
export function sampleGait(clip:IdleClip,info:AuthoringRig,t:number):PoseFrame&{weight:number;phase:string;layers:{time:number;gait:number;left:string;right:string}}
export function gaitLoopErrors(clip:IdleClip):string[]
