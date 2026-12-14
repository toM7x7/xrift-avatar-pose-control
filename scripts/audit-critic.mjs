import fs from 'node:fs'
import {directAndReview} from '../src/authoring/critic.mjs'
import {criticBrief} from '../service/critic-brief.mjs'
import {constrainPlan} from '../service/constrain-plan.mjs'
import {grade} from './audit-stories.mjs'
const cases=[["カフェの行列にワクワクしてたのに自分の前で完売","dip|open|reach","sad|collapse"],
["抽選で落選だと思ったら補欠から当選した","sad|collapse","cheer|jump|proud"],
["ドヤ顔でステージに立ったらズボンの値札を見られた","proud|open","scratch|turn"],
["一人でダンスしてたら窓の外から見られて赤面","dance|wild","scratch|turn"],
["試合に負けて膝から崩れたあと、仲間の声援で奮起","collapse","proud|cheer"],
["バイバイしたのに同じエレベーターに乗って気まずい","wave","scratch|turn|tilt"],
["得意げにネタを披露したら会場が無人だった","proud|open","sad|shock|tilt"],
["店員さんに花を差し出したら断られてしょんぼり","reach","sad|collapse"],
["天井からの物音にびっくり、ただの猫で安心","shock","nod|dip"],
["自信満々で登場したけど出番を間違えて平謝り","proud|open","dogeza|bow"],
["ラスト一個のプリンを楽しみにしてたのに食べられて地団駄","dip|open","stomp"],
["客席に向かって手を振ったら予想外の拍手喝采で大喜び","wave","cheer|jump|proud"]]
const initial=[{"motion":"routine","rate1":"fast","beats1":"2","rate2":"fast","rate3":"slow","plan":"dip-shock-sad"},{"motion":"routine","rate1":"slow","rate2":"fast","size3":"strong","beats3":"2","plan":"sad-shock-cheer.dip"},{"motion":"routine","rate2":"fast","rate3":"slow","plan":"open.proud-shock-sad"},{"motion":"routine","rate2":"fast","size3":"soft","plan":"dance-shock-scratch.turn"},{"motion":"routine","size3":"strong","plan":"collapse-shock-cheer.dip"},{"motion":"routine","rate2":"fast","plan":"wave-shock-turn"},{"motion":"routine","rate2":"fast","rate3":"slow","plan":"open.proud-shock-sad"},{"motion":"routine","rate2":"fast","size2":"soft","rate3":"slow","plan":"reach-shock-sad"},{"motion":"routine","rate1":"fast","rate2":"slow","size3":"soft","plan":"shock-tilt-nod"},{"motion":"routine","rate2":"fast","plan":"open.proud-shock-dogeza"},{"motion":"routine","size1":"soft","rate2":"fast","size3":"strong","plan":"open.dip-shock-stomp"},{"motion":"routine","rate3":"fast","plan":"wave-open.shock-cheer.dance"}]
cases.push(...[["優勝して大喜びしたらユニフォームが裏返しで赤面","cheer|jump|proud","scratch|turn"],
["遠征を楽しみにしていたけど、突然の欠航でがっかり","open|dip","sad|collapse"],
["落ち込んでたけど、繰り上げで金メダル獲得","sad|collapse","cheer|proud|jump"],
["ステージで自慢の歌を披露したらマイクがミュートだった","proud|open","scratch|turn|shock"],
["知らない人に挨拶したら推し本人で大歓喜","wave","cheer|jump"],
["わくわくして箱を開けたら嫌いな虫がいてびっくり","dip|open|reach","shock"]])
initial.push(...[{"motion":"routine","size1":"strong","beats1":"2","rate2":"fast","size3":"soft","plan":"cheer.dip-shock-scratch.turn"},
{"motion":"routine","size1":"soft","beats1":"2","rate2":"slow","plan":"open.dip-sad"},
{"motion":"routine","rate1":"slow","rate2":"fast","size3":"strong","beats3":"2","plan":"sad-shock-cheer.dip"},
{"motion":"routine","size1":"strong","beats1":"3","rate2":"fast","rate3":"slow","plan":"proud.dance-shock-sad"},
{"motion":"routine","rate3":"fast","plan":"wave-open.shock-cheer.dance"},
{"motion":"routine","size1":"soft","beats1":"2","rate2":"fast","plan":"open.dip-shock"}])
let n=0,m=0,frames=0,speed=0,slide=0
const photos=[]
for(const [i,[text,a,b]] of cases.entries()){
 if(i===12){console.log("calibration",{n,m});n=m=0}
 const first=constrainPlan(text,initial[i])
 const r=directAndReview(first,criticBrief(text))
 const before=grade(first,a,b),after=grade(r.intent,a,b)
 n+=+before;m+=+after
 if(r.failed||r.issues.length)throw Error(text)
 for(const body of r.bodies){
  frames+=body.frames
  speed=Math.max(body.maxSpeed.value,speed);slide=Math.max(body.maxSlide,slide)
 }
 console.log(i+1,before,after,first.plan,'=>',r.intent.plan,r.critic?.checked,r.critic?.before,r.critic?.after)
 if(r.critic?.changed)photos.push(first,r.intent)
}
console.log("fresh",{n,m,speed,slide,frames})
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(photos))
