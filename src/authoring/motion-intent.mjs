// A small, deterministic Japanese grammar. Reject unsupported words instead of
// quietly discarding user instructions. Never treat a prompt as a path or code.
import standing from '../../specs/standing-idle.v1.json' with {type:'json'}
import crouch from '../../specs/crouch-idle.v1.json' with {type:'json'}
import walk from '../../specs/crouch-walk.v1.json' with {type:'json'}
import bounce from '../../specs/crouch-bounce.v1.json' with {type:'json'}
import {makeBow} from './bow.mjs'
import {makeSocialPose} from './social-poses.mjs'
import {socialNames,checkSocialIntent,parseSocialMotion} from './social-intent.mjs'
import {makeLearned} from './learned-master.mjs'
import {dynamicNames,learnedNames,exerciseNames,checkDynamicIntent,parseDynamicMotion} from './dynamic-intent.mjs'
import {makeExercise} from './item-motion.mjs'
import {makeDynamicPose} from './dynamic-poses.mjs'
import {makeDogeza} from './dogeza.mjs'
import {parseComposition,checkComposedIntent} from './composed-intent.mjs'
import {makeComposedPose} from './composed-pose.mjs'

import {makeRoutine,validateRoutine} from './routine.mjs'
const presets={standing,crouch,walk,bounce}
const WALK_ARMS_OPEN=38
const words=[
 ['motion','bounce',/煽り屈伸|煽りしゃがみ|しゃがみ連打|連続屈伸|屈伸(?:する|して)?|煽る|あおる|煽り|あおり|しゃがんで立つ/],
 ['motion','walk',/しゃがみ歩き|しゃがんで歩く|しゃがみながら歩く|忍び足/],
 ['motion','crouch',/しゃがみ待機|しゃがんで待機|しゃがんで|しゃがむ|しゃがみ|かがむ/],
 ['motion','standing',/立ち待機|立って待機|立つ|直立/],
 ['pace','slow',/ゆっくり(?:と)?|遅く/],['pace','fast',/素早く|速く|早く/],
 ['breath','subtle',/呼吸を小さく/],['breath','full',/呼吸を大きく/],
 ['lift','low',/足を低く/],['lift','high',/足を高く/],
 ['rhythm','even',/均等に/],['rhythm','accent',/強弱をつけて/],
 ['depth','low',/深く|深めに?|低く/],['depth','high',/浅く|浅めに?/],
 ['arms','open',/(?:両?腕|両手)を?(?:少し)?(?:横に)?(?:広げて|広げる|開いて|開く)/],
 ['count',null,/([0-9]+|[一二三四五六七八])回/]
]
export function parseMotion(text){
 const normalized=text.normalize('NFKC')
 if(normalized.trimStart().startsWith('合成'))return parseComposition(normalized.trim())
 // Sentence punctuation is optional, but must not join two parts of a number.
 if(/\.\s*\d|\d[\s、。,.!]+\d/.test(normalized))throw new Error('回数は1〜8の整数で指定してください')
 let rest=normalized.replace(/[\s、。,.！!]/g,'')
 const dynamic=parseDynamicMotion(rest)
 if(dynamic)return dynamic
 const social=parseSocialMotion(rest)
 if(social)return social
 const result={}
 while(rest){
  let found=false
  for(const [key,value,pattern] of words){
   const m=pattern.exec(rest)
   if(!m||m.index!==0)continue
   if(key in result)throw new Error('指定が重複しています　'+m[0])
   result[key]=value??(Number(m[1])||'一二三四五六七八'.indexOf(m[1])+1)
   rest=rest.slice(m[0].length);found=true;break
  }
  if(!found)throw new Error('未対応の表現　'+rest.slice(0,20))
 }
 if(!result.motion)throw new Error('動作を指定してください')
 if(result.count!==undefined&&result.motion==='crouch')result.motion='bounce'
 return result
}

// Formatting, URL restore and control construction need only schema checks.
export function validateMotion(intent){
 if(!intent||typeof intent.motion!=='string')throw new Error('未対応の動作')
 const {motion}=intent
 if(motion==='routine')return validateRoutine(intent)
 if(motion==='compose')return checkComposedIntent(intent)
 if(Object.hasOwn(dynamicNames,motion))return checkDynamicIntent(intent)
 if(Object.hasOwn(socialNames,motion))return checkSocialIntent(intent)
 if(!Object.hasOwn(presets,intent.motion))throw new Error('未対応の動作')
 const {pace,arms,depth,count,breath,lift,rhythm}=intent
 for(const key of Object.keys(intent))if(!['motion','pace','arms','depth','count','breath','lift','rhythm'].includes(key))throw new Error('未対応の指定　'+key)
 if(count!==undefined&&(!Number.isInteger(count)||count<1||count>8||motion!=='bounce'))throw new Error('回数は屈伸の1〜8回に指定できます')
 if(arms!==undefined&&arms!=='open')throw new Error('腕の指定を確認してください')
 if(depth!==undefined&&(!['low','high'].includes(depth)||!['bounce','crouch'].includes(motion)))throw new Error('深さはしゃがみと屈伸で指定できます')
 if(pace!==undefined&&(!['slow','fast'].includes(pace)||motion!=='bounce'))throw new Error('速さの指定は屈伸に対応しています')
 if(breath!==undefined&&(!['subtle','full'].includes(breath)||!['standing','crouch'].includes(motion)))throw new Error('呼吸は立ち待機としゃがみ待機で指定できます')
 if(lift!==undefined&&(!['low','high'].includes(lift)||motion!=='walk'))throw new Error('足の高さはしゃがみ歩きで指定できます')
 if(rhythm!==undefined&&(!['even','accent'].includes(rhythm)||motion!=='bounce'||count===1))throw new Error('強弱は2回以上の屈伸で指定できます')
 if(arms&&!presets[motion].idle.engine&&!presets[motion].keys.base.hands?.left?.position)throw Error('この動作は腕の調整に未対応です')
}

export function makeMotion(intent){
 if(intent?.motion==='routine')return makeRoutine(intent)
 validateMotion(intent)
 const {motion,pace,arms,depth,count,breath,lift,rhythm}=intent
 if(motion==='compose')return makeComposedPose(intent)
 if(Object.hasOwn(dynamicNames,motion)){
  if(Object.hasOwn(learnedNames,motion))return makeLearned(intent)
  if(Object.hasOwn(exerciseNames,motion))return makeExercise(intent)
  return motion==='dogeza'?makeDogeza(intent):makeDynamicPose(intent)
 }
 if(Object.hasOwn(socialNames,motion))return motion==='bow'?makeBow(intent):makeSocialPose(intent)
 const clip=structuredClone(presets[motion])
 const {keys,idle}=clip
 if(motion==='bounce'){
  const period=pace==='slow'?.75:pace==='fast'?.3:.4,n=count??2
  idle.duration=Number((period*n).toFixed(4))
  idle.breath.period=period
  const second=rhythm==='even'?1:rhythm==='accent'?.65:.89
  idle.breath.depths=Array.from({length:n},(_,i)=>i%2?second:1)
  if(depth)keys.dip.pelvis.offset[1]=depth==='high'?-.24:-.38
 }
 if(breath)idle.breath.depths=idle.breath.depths.map(d=>d*(breath==='full'?1.5:.5))
 // The walk is planned from the ground up: its controls are words the body engine knows, in degrees and leg lengths.
 if(motion==='walk')Object.assign(idle.engine.set,lift&&{clear:lift==='high'?.05:.01},arms&&{armOut:WALK_ARMS_OPEN})
 if(motion==='crouch'&&depth){
  for(const k of Object.values(keys))k.pelvis.offset[1]+=depth==='high'?.065:-.035
 }
 if(arms&&motion!=='walk'){
  for(const [side,sign] of [['left',1],['right',-1]]){
   const hand=keys.base.hands?.[side]
   if(!hand?.position)throw new Error('この動作は腕の調整に未対応です')
   const dx=sign*(motion==='standing'?.035:.055)
   hand.position[0]+=dx
   if(motion==='standing'){
    // Lift the wrist as the arm opens to stay within reach. Keep the same inhale delta.
    hand.position[1]+=.01
    keys.inhale.hands[side].position[0]+=dx
    keys.inhale.hands[side].position[1]+=.01
   }
   if(keys.dip)keys.dip.hands[side].position[0]=sign*.55
  }
 }
 return clip
}
