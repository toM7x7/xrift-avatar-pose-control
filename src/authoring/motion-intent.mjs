// A small, deterministic Japanese grammar. Reject unsupported words instead of
// quietly discarding user instructions. Never treat a prompt as a path or code.
import standing from '../../specs/standing-idle.v1.json' with {type:'json'}
import crouch from '../../specs/crouch-idle.v1.json' with {type:'json'}
import walk from '../../specs/crouch-walk.v1.json' with {type:'json'}
import bounce from '../../specs/crouch-bounce.v1.json' with {type:'json'}

const presets={standing,crouch,walk,bounce}
const words=[
 ['motion','bounce',/煽り屈伸|煽りしゃがみ|しゃがみ連打|連続屈伸|屈伸(?:する|して)?|煽る|あおる|煽り|あおり|しゃがんで立つ/],
 ['motion','walk',/しゃがみ歩き|しゃがんで歩く|しゃがみながら歩く|忍び足/],
 ['motion','crouch',/しゃがみ待機|しゃがんで待機|しゃがんで|しゃがむ|しゃがみ|かがむ/],
 ['motion','standing',/立ち待機|立って待機|立つ|直立/],
 ['pace','slow',/ゆっくり(?:と)?|遅く/],['pace','fast',/素早く|速く|早く/],
 ['depth','low',/深く|深めに?|低く/],['depth','high',/浅く|浅めに?/],
 ['arms','open',/(?:両?腕|両手)を?(?:少し)?(?:横に)?(?:広げて|広げる|開いて|開く)/],
 ['count',null,/([0-9]+|[一二三四五六七八])回/]
]
export function parseMotion(text){
 let rest=text.normalize('NFKC').replace(/[\s、。,.！!]/g,'')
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

export function makeMotion(intent){
 if(!intent||!Object.hasOwn(presets,intent.motion)||typeof intent.motion!=='string')throw new Error('未対応の動作')
 const {motion,pace,arms,depth,count}=intent
 for(const key of Object.keys(intent))if(!['motion','pace','arms','depth','count'].includes(key))throw new Error('未対応の指定　'+key)
 if(count!==undefined&&(!Number.isInteger(count)||count<1||count>8||motion!=='bounce'))throw new Error('回数は屈伸の1〜8回に指定できます')
 if(arms!==undefined&&arms!=='open')throw new Error('腕の指定を確認してください')
 if(depth!==undefined&&(!['low','high'].includes(depth)||!['bounce','crouch'].includes(motion)))throw new Error('深さはしゃがみと屈伸で指定できます')
 if(pace!==undefined&&(!['slow','fast'].includes(pace)||motion!=='bounce'))throw new Error('速さの指定は屈伸に対応しています')
 const clip=structuredClone(presets[motion])
 const {keys,idle}=clip
 if(motion==='bounce'){
  const period=pace==='slow'?.75:pace==='fast'?.3:.4,n=count??2
  idle.duration=Number((period*n).toFixed(4))
  idle.breath.period=period
  idle.breath.depths=Array.from({length:n},(_,i)=>i%2?.89:1)
  if(depth)keys.dip.pelvis.offset[1]=depth==='high'?-.24:-.38
 }
 if(motion==='crouch'&&depth){
  for(const k of Object.values(keys))k.pelvis.offset[1]+=depth==='high'?.065:-.035
 }
 if(arms){
  for(const [side,sign] of [['left',1],['right',-1]]){
   const hand=keys.base.hands?.[side]
   if(!hand?.position)throw new Error('この動作は腕の調整に未対応です')
   hand.position[0]+=sign*(motion==='standing'?.035:.055)
   if(keys.dip)keys.dip.hands[side].position[0]=sign*.55
  }
 }
 return clip
}
