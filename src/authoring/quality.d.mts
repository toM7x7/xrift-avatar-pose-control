import type {PreparedRig} from '../vendor/render-pose.mjs'
import type {ActionClip,AuthoredPoseMetrics,AuthoredPoseOptions} from './types.d.mts'
export interface Verdict{metric:string;value:number|null;limit:number|null;at:number|null;status:'pass'|'warn'|'fail'|'n/a'}
export interface EvaluatedFrame{t:number;phase:string;weight:number;channels:Record<string,number>}
export const DEFAULT_THRESHOLDS:Readonly<Record<string,number>>
export function frameChannels(result:AuthoredPoseMetrics):Record<string,number>
export function summarize(frames:EvaluatedFrame[],thresholds?:Record<string,unknown>):{verdicts:Verdict[];score:string}
export function evaluateAction(rig:PreparedRig,clip:ActionClip,options?:{fps?:number;holdFor?:number;beamFor?:number;heading?:number;origin?:unknown;hostPose?:((t:number)=>void)|null;charge?:number;options?:AuthoredPoseOptions}):{frames:EvaluatedFrame[];verdicts:Verdict[];score:string;maxSlide:number;maxSpeed:{value:number;bone:string|null;t:number};maxJump:{value:number;side:string|null;t:number};/** Largest frame-to-frame rise of the fastest joint's speed (deg/s): a velocity step. */maxSpeedStep:{value:number;bone:string|null;t:number;phase:string|null};thresholds:Record<string,unknown>;total:number}
/** Evaluate a held-prop clip (clip.prop / clip.phases / clip.timeline) over its scripted timeline, upper body over the host's legs. */
export function evaluateHeld(rig:PreparedRig,clip:object,options?:{fps?:number;heading?:number;origin?:unknown;hostPose?:((t:number)=>void)|null;options?:AuthoredPoseOptions}):ReturnType<typeof evaluateAction>
/** The shared loop behind every evaluate*: a custom sampler can be measured by the same rules. solve(t) returns null for frames the action does not touch. */
export function evaluateTimeline(rig:PreparedRig,clip:{quality?:Record<string,unknown>},options:{fps?:number;total:number;hostPose?:((t:number)=>void)|null;solve:(t:number)=>{frame:{weight?:number;phase?:string};result:AuthoredPoseMetrics;channels?:Record<string,number>}|null}):ReturnType<typeof evaluateAction>
/** Evaluate a hand-tracks clip (clip.tracks, see tracks.mjs) over a script of hits. */
export function evaluateTracks(rig:PreparedRig,clip:ActionClip,options:{script:import('./tracks.mjs').TrackEvent[];fps?:number;total?:number|null;heading?:number;origin?:unknown;hostPose?:((t:number)=>void)|null;options?:AuthoredPoseOptions}):ReturnType<typeof evaluateAction>
