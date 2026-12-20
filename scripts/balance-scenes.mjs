// Same landing, different closing beats. Derive each pose from the
// normal language path, and sample time on the exported 60 Hz grid.
import assert from 'node:assert/strict'
import {readRequest} from '../service/request.mjs'
import {makeRoutine,routineText} from '../src/authoring/routine.mjs'
import {balanceMarks} from './balance-gallery.mjs'

const requests=[
 "空中で右に2回転。着地で左へよろけて踏ん張る",
 "ジャンプを2回。降りたら両腕を回しながら転倒を防ぐ",
 "前宙から着地して魔法で急ブレーキ",
 "ジャンプ→漫画みたいに腕をぐるぐる回して踏ん張る→一礼",
 "前宙→接地で慣性を殺す→胸を張る",
 "左手を振る→バク宙→着地でおっとっと→頭をかいてごまかす",
 "背中から後ろ宙返り、着地でおっとっと、照れ隠し",
 "空中ダッシュ→着地で逆噴射して姿勢を立て直す",
 "左足で飛び蹴り→着地でよろけるも耐える"
]

const profiles=[
 ['airspin-balance','airspin-balance-turn-proud','airspin-balance-scratch-bow'],
 ['jump-balance','jump-balance-proud-curtain','jump-balance-turn-scratch'],
 ['flip-balance','flip-balance-proud-cheer','flip-balance-shock-bow'],
 ['jump-balance-bow','jump-balance-proud-bow','jump-balance-turn-bow'],
 ['flip-balance-proud','flip-balance-cheer-proud','flip-balance-shock-proud'],
 ['wave-flip-balance-scratch','wave-flip-balance-turn-scratch','wave-flip-balance-bow-scratch'],
 ['flip-balance-scratch'],['airdash-balance'],['airkick-balance']
]
const finales=[
 "空中で右に2回転、着地で左によろけたが踏みとどまったら拍手喝采",
 "二段ジャンプから着地で逆噴射したのに客席は無人だった",
 "ピエロみたいにジャンプ、着地で両腕をぶんぶん回して耐えたら先生と目が合って赤面",
 "前宙の着地直後にバランスを崩しかけて手が泳いだ。まさかの新記録",
 "滑空の後、着地でふらついたけど耐えたら自分に拍手したくなった",
 "空中キックで着地後に腕を回しつつ何とか立て直す。最後に腰に両手を添えて胸を張る"
]
const closing=[
 ["airspin-balance-wave-curtain","airspin-balance-scratch-bow","airspin-balance-cheer-wave"],
 ["boost-balance-turn-sad","boost-balance-tilt-wave","boost-balance-scratch-proud"],
 ["jump-balance-scratch-turn","jump-balance-scratch-wave","jump-balance-turn-bow"],
 ["flip-balance-proud-cheer","flip-balance-cheer-dance","flip-balance-nod-proud"],
 ["glide-balance-clap-proud","glide-balance-nod-clap","glide-balance-scratch-clap"],
 ["airkick-balance-proud","airkick-balance-curtain-proud","airkick-balance-turn-proud"]
]

const words={tilt:'首をかしげる',sad:'うつむく',nod:'うなずく',clap:'自分に拍手',dance:'喜びのダンス',turn:'周りを見る',scratch:'照れ隠し',bow:'礼',curtain:'深いお辞儀',proud:'胸を張る',cheer:'両手を上げる',wave:'手を振る',shock:'慌てる'}
const show=s=>[s.start+(s.peak??.5)*s.length,s.role==='akimbo'?'手を腰に寄せる':words[s.row[0]]]
export const balanceScenes=()=>arrange(requests,profiles)
export const balanceFinales=()=>arrange(finales,closing)
function arrange(requests,profiles){
 const result=[]
 for(const [n,prompt] of requests.entries()){
  const {takes}=readRequest(prompt)
  assert.equal(takes?.length,3,prompt)
  for(const [i,plan] of profiles[n].entries()){
   const {intent,label}=takes[i]
   assert.equal(intent.plan,plan,prompt)
   const {idle}=makeRoutine(intent)
   const steps=idle.routine
   const j=steps.findIndex(s=>s.balance)
   const e=steps[j]
   assert.ok(e?.balance.arrival)
   const m=balanceMarks(e,steps[j-1])
   const head=steps.slice(0,j-1).map(show),tail=steps.slice(j+1).map(show)
   const count=head.length+tail.length
   const ix=[[0,1,2,3,4,5,6,8],[0,1,2,3,4,6,8],[0,1,3,4,6,8],[0,1,3,6,8]][count]
   const marks=[...head,...ix.map(k=>m[k]),...tail]
   const seconds=marks.map(([t])=>Math.round(t*60)/60)
   const phases=marks.map(([,title])=>title)
   assert.ok(phases.length===8&&phases.every(Boolean),intent.plan)
   assert.ok(seconds.every((t,i)=>t>(seconds[i-1]??0)&&t<idle.duration),intent.plan)
   result.push({prompt,label,intent,title:routineText(intent),phases,seconds})
  }
 }
 return result
}
