// The learned channels are absolute targets in the reference body space.
// The solver still owns joint ranges. Feet follow the authored contact schedule.
import {Quaternion} from 'three'
import {resolveKey} from './clip.mjs'
import {balanceFeet} from './master-balance.mjs'
import {anchorKneel,bowWeight,makeFloor} from './master-floor.mjs'
import labels from './learned-labels.json' with {type:'json'}
import {danceStep,makeDance,extraDance} from './master-dance.mjs'
import {makeGreeting} from './master-greeting.mjs'
import {makeExercise} from './item-motion.mjs'
import {learnedNames} from './dynamic-intent.mjs'
import {trackChannels} from './track-channels.mjs'
import model from './masters-v1.json' with {type:'json'}

export function makeLearned({motion,pace}){
 if(!Object.hasOwn(model.tracks,motion))throw Error('未学習の動作です')
 let clip
 if(motion==='A71'||motion==='A22'||Object.hasOwn(extraDance,motion))clip=makeDance(motion)
 else if(['A61','A62','A63'].includes(motion))clip=makeFloor(motion)
 else if(motion==='R51'||motion==='R52'||Object.hasOwn(labels,motion)){
  clip=makeExercise({motion:'stretch'})
  delete clip.idle.exercise
  clip.id=motion
  clip.idle.duration=labels[motion]?.duration??(motion==='R51'?2.2:1.6)
 }else clip=makeGreeting(motion)
 clip.title=learnedNames[motion]
 const factor=pace==='fast'?.85:pace==='slow'?1.2:1
 clip.idle.duration=Math.round(clip.idle.duration*factor*60)/60
 if(clip.idle.dogeza)clip.idle.breath.period=clip.idle.duration
 clip.idle.learned=motion
 return clip
}
export function predictMaster(id,u){
 const track=model.tracks[id]
 const {count}=track
 const channels=trackChannels(track)
 const v=u*count,k=Math.floor(v),s=v-k
 const w=[(1-s)**3,4-6*s*s+3*s**3,1+3*s+3*s*s-3*s**3,s**3]
 return channels.map(c=>Array.isArray(c)?
  w.reduce((sum,a,j)=>sum+a*c[(k+j-1+count)%count],0)/6e6:c/1e6)
}
export function sampleLearned(clip,info,t){
 const {duration,learned:id}=clip.idle
 const time=((t%duration)+duration)%duration,u=time/duration
 // Lock the interior of both intentional stops. Smooth fitted transitions
 // remain outside the plateau to avoid a twitch at either boundary.
 const phase=id==='R51'?(u>=.30&&u<=.45?.375:u>=.64&&u<=.70?.67:u):u
 const y=predictMaster(id,phase)
 const f=resolveKey(clip.keys.base,info)
 f.pelvis={offset:y.slice(0,3),rot:y.slice(3,6)}
 f.torso.rot=y.slice(6,9)
 f.head.rot=y.slice(9,12)
 if(['R62','R64','R67','R70','R75','A36'].includes(id))f.feet=balanceFeet(id,u)
 const step=id==='A71'?danceStep(u*8):null
 for(const [side,i] of [['left',12],['right',20]]){
  if(step)Object.assign(f.feet[side],step[side])
  f.clavicles[side]=[0,y[i]]
  f.hands[side]={point:'wrist',position:y.slice(i+1,i+4),q:new Quaternion().fromArray(y,i+4).normalize().toArray()}
 }
 if(clip.idle.dogeza){
  anchorKneel(f)
  return {...f,weight:1,phase:'kneel',layers:{time,breath:bowWeight(id,u),sway:.5}}
 }
 return {...f,weight:1,phase:'idle',layers:{time,breath:0,sway:.5}}
}
