import type {ActionClip,AuthoringRig,PoseFrame,TracksSpec} from './types.d.mts'
export interface TrackHit{t:number;interval:number;power:number;prevT:number|null;prevInterval:number|null}
export interface TracksState{startedAt:number;endAt:number;hands:{left:TrackHit|null;right:TrackHit|null};finaleAt:number|null;finalePower:number;tremor:boolean}
export type TrackEvent={t:number;hand:'left'|'right';interval:number;power?:number;tremor?:boolean}|{t:number;finale:true;power?:number;tremor?:boolean}
export const DEFAULT_TRACKS:Readonly<Required<Omit<TracksSpec,'rest'|'strike'|'both'|'finale'>>&{finale:{in:number;hold:number;out:number;phase:string}}>
export function tracksOf(clip:ActionClip):Required<TracksSpec>
export function strikeEnvelope(s:number,interval:number,env?:TracksSpec['envelope']):number
export function finaleEnvelope(s:number,fin?:TracksSpec['finale']):number
export function startTracks(t:number):TracksState
export function hitHand(state:TracksState,side:'left'|'right',t:number,options:{interval:number;power?:number;linger?:number}):TracksState
export function finaleAt(state:TracksState,t:number,options?:{power?:number;linger?:number}):TracksState
export function sampleTracks(clip:ActionClip,info:AuthoringRig,state:TracksState,now:number):(PoseFrame&{weight:number;phase:string;extension:{left:number;right:number}})|null
export function scriptedTracks(script:TrackEvent[],options?:{linger?:number;finaleLinger?:number}):(t:number)=>TracksState|null
