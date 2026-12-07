import type {AuthoringRig,PoseFrame,PoseKey} from './types.d.mts'
export interface IdleSpec{duration:number;fps?:number;base:string;breath?:{key:string;period?:number;inhaleShare?:number;depths?:number[]};sway?:{from:string;to:string;period?:number;amount?:number;phase?:number}}
export interface IdleClip{id:string;version:string;title?:string;keys:Record<string,PoseKey>;idle:IdleSpec}
export interface IdleLayers{time:number;breath:number;sway:number}
/** Deep merge of authored keys: objects merge, arrays and numbers replace. */
export function mergeKey(base:PoseKey,over:PoseKey):PoseKey
/** 0 (exhaled) → 1 (inhaled) → 0 over one cycle u∈[0,1), C1 continuous. */
export function breathCurve(u:number,inhaleShare?:number):number
export function idleWeights(clip:IdleClip,t:number):IdleLayers
export function idleLoopErrors(clip:IdleClip):string[]
export function idleKeys(clip:IdleClip,info:AuthoringRig):{base:PoseFrame;inhale?:PoseFrame;from?:PoseFrame;to?:PoseFrame}
export function sampleIdle(clip:IdleClip,info:AuthoringRig,t:number):PoseFrame&{weight:number;phase:string;layers:IdleLayers}
