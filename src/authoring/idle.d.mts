import type {AuthoringRig,PoseFrame,PoseKey} from './types.d.mts'
export interface IdleSpec{
 duration:number
 fps?:number
 /** Reuse the recorded first pose for the final sample. Always enabled for gait. */
 repeatFirstFrame?:boolean
 /** Kneeling cycle, including the bow hold and fixed knee contacts. */
 dogeza?:boolean
 masterGround?:string
 masterSpin?:string
 masterBalance?:string
 masterGesture?:string
 masterGreeting?:'R01'|'R06'|'R11'|'R12'
 masterComic?:string
 masterDance?:string
 masterFloor?:'A61'|'A62'|'A63'
 learned?:`${'A'|'R'}${number}`
 routine?:Array<{row:string[];start:number;length:number;beats:number;peak?:number;fromKnees?:boolean;toKnees?:boolean;teacher?:boolean;adjusted?:boolean;look?:'left'|'right';hand:'left'|'right'|'both';power:number}>
 exercise?:{motion:'stretch'|'swing'|'sidebend'|'fold'|'hoist'|'push'|'alternate'|'ride';power:number;peak:number;side?:'left'|'right'}
 /** Learned shoulder-frame motion for a four-beat composition. */
 trajectory?:{style:'groove'|'wave'|'robot'|'circle';leftArm?:string;rightArm?:string;sway:number;dip:number;bpm:number}
 /** Key that carries the posture. Every loop has one except an engine loop. */
 base?:string
 breath?:{key:string;period?:number;inhaleShare?:number;depths?:number[]}
 sway?:{from:string;to:string;period?:number;amount?:number;phase?:number}
 /** One full stride in place. Do not combine with breath or sway. */
 gait?:import('./gait.d.mts').GaitSpec
 /** One stride planned by the body engine. Has no keys, and stands alone. */
 engine?:{move:'walk'|'crouchRun'|'sneak';speed:number;duty?:number;set?:Record<string,number>}
}
export interface IdleClip{id:string;version:string;title?:string;keys:Record<string,PoseKey>;idle:IdleSpec}
export interface IdleLayers{time:number;breath:number;sway:number}
/** Deep merge of authored keys: objects merge, arrays and numbers replace. */
export function mergeKey(base:PoseKey,over:PoseKey):PoseKey
/** 0 (exhaled) → 1 (inhaled) → 0 over one cycle u∈[0,1), C1 continuous. */
export function breathCurve(u:number,inhaleShare?:number):number
export function idleWeights(clip:IdleClip,t:number):IdleLayers
export function idleLoopErrors(clip:IdleClip):string[]
export function idleKeys(clip:IdleClip,info:AuthoringRig):{base:PoseFrame;inhale?:PoseFrame;from?:PoseFrame;to?:PoseFrame}
export function sampleIdle(clip:IdleClip,info:AuthoringRig,t:number):PoseFrame&{weight:number;phase:string;layers:IdleLayers|ReturnType<typeof import('./gait.mjs').sampleGait>['layers']}
