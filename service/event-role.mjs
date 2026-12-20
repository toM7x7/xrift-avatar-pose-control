// A narrated action can belong to somebody else. Resolve the observer's
// own response before asking how the opening action should look.
import {blocksMotion} from '../planner/text-guard.mjs'
import {simpleBeat} from './air-director.mjs'
import {closingPose} from './closing-pose.mjs'
import {uprightWords} from './invert-features.mjs'
const witness=/(?:友人|友達|友だち|親友|仲間|友|相手|[先後]輩|家族|彼女?|知人|同僚|曲芸師|芸人|コーチ|先生|あの人|選手|相棒|[父母姉妹兄弟]|子供|子ども|あの子|子|誰か|隣の人|知り合い|周囲|まわり|みんな|人)(?:たち|さん|ちゃん)?/
const performed=/(?:倒立|逆立[ちっつ]|[ふぐ]らつ|持ち直|立て直|こらえ|堪え|耐え|踏[んみ]|踏張|おっとっと|よろ[けめ]|転[倒びんぶ]|つまず|リカバリ|急停止|滑[っり]|体勢を戻)/
const respond=/(?:拍手|手を[叩た]|一礼|お[じ辞][ぎ儀]|会釈|頭を[下さ]げ|手を?[振ふ]|バイバイ|挨拶|うなず|頷|驚|びっくり|万歳|バンザイ|土下座|ジャンプ|ぴょん|ガッツポーズ)/
const cancel=/(?:しない[で。!、]?|じゃなくて?|ではなくて?|せずに?|[抜ぬ]きで?|省[きくい]|無しで?|なしで?|禁止|やらずに?|やめ(?:て|た|る)|要らない|いらない|代わりに|(?:よろけ|ふらつか|つまずか|立て直さ|踏ん張ら|倒れ)(?:ないで|ずに?)|(?:中止|キャンセル|取り[消や]し)(?:して)?)/
const own=/(?:僕|俺|私|自分|わたし)(?:自身|だけ)?[はもが]/
const reaction=/(?:拍手|驚き|声援|歓声|驚いて|びっくり)(?:が|する人|してくれ|をもら|された|を浴)/
const agent=new RegExp(witness.source+'(?:は|が|の足が).{0,14}$')
const ownedBy=new RegExp(witness.source+'の(?:見事な|得意な|華麗な|自慢の|みごとな)?$')
export function eventRole(text){
 const s=uprightWords(text).replace(/手を([一二三123])回(?:叩|たた)(?:く|いて|いた)/g,'$1回拍手')
 const k=s.search(performed)
 if(k<0||s.length>80||/(?:毛|髪).{0,5}逆立/.test(s))return
 const start=s.slice(0,k),action=s.slice(k)
 // A reaction may be narrated before its cause. Keep an explicit
 // first-person beat when a different actor owns the next clause.
 const cause=start.match(/^(?:僕|俺|私|自分|わたし)(?:は|が|も)(.{1,15}?)(?:した|してた|したい|する|したかった)の(?:は|が)(.+)$/)
 if(cause&&agent.test(cause[2])&&respond.test(cause[1])&&!blocksMotion(cause[1])&&
    /(?:た|る|だ)(?:ため|から|おかげ|せい|ので)/.test(action))return {only:cause[1]}
 const first=start.match(/^(?:僕|俺|私|自分|わたし)(?:は|が|も)([^。!、,]+)[。!、,](.+)$/)
 if(first&&agent.test(first[2])&&respond.test(first[1])&&!blocksMotion(first[1])&&
    !/(?:体|姿勢|バランス|人を|見せて)/.test(first[2])&&/(?:ている|てる|した|った)(?:から|せい|ため|んだ|ので|のだ|[。!]*$)/.test(action))
  return {only:first[1].replace(/拍手を(?:送|返)[っるりすし]/,'拍手')}
 let cut=0
 const no=cancel.exec(action)
 if(no&&no.index<24&&!/(?:無[重引]力|腰が抜|床が抜|重力.{0,6}抜|回転|ひねり|スピン|腕.{0,6}回|誰も|客席|観客)/.test(action.slice(0,no.index)))cut=no.index+no[0].length
 if(!cut){
  const before=agent.test(start)||ownedBy.test(start)&&own.test(action)||/(?:まわり|周り|みんな|全員|他の人)(?:は|が|で)?$/.test(start)
  const other=action.match(witness)
  const marker=/(?<=倒立|逆立ち)を(?:見[たて]|目撃)|(?:のを|場面を|ところを|様子を|姿を|人を|[先後]輩を|友人を|選手を)(?:横[でか]ら?|隣で)?(?:見[たてな]|目撃|見守|眺め|観て)|(?:として|見ていた)(?:自分|私|僕|俺)|目の前で.{0,8}のを見て/
  const view=marker.exec(action)
  if(view&&!/見[たて](?:ほし|欲し|くれ|もら|い[。!]*$)/.test(action.slice(view.index)))cut=view.index+view[0].length
  if(other&&other.index<27){
   const end=other.index+other[0].length
   const p=/^(?:の方|のほう|の方向|の隣|の横)?(?:に|へ|を|で)(?:向かって|向けて|向いて|見[てた]|応える)?/.exec(action.slice(end))
   if(p&&!/(?:られた|もらっ|された|てくれ|[がは]拍手|人違い)/.test(action.slice(end)))cut=Math.max(cut,end+p[0].length)
  }
  const actorAfter=other&&/^(?:は|が)/.test(action.slice(other.index+other[0].length))&&own.test(action.slice(other.index+other[0].length))
  if(before||actorAfter){
   const me=own.exec(action),seen=/(?:てる|た|だ|した)(?:ので|から|のに|姿を見て|のが見え|ところを見て)/.exec(action)
   const m=me??seen
   if(m)cut=Math.max(cut,m.index+m[0].length)
  }
 }
 if(!cut)return
 const tail=action.slice(cut).replace(/^[にて、。!.,→]+/,'')
 if(!respond.test(tail)||performed.test(tail)||blocksMotion(tail)||reaction.test(tail))return
 const cue=tail.match(respond)
 if(/拍手|手を[叩た]/.test(cue[0]))return {only:tail.replace(/拍手を返[すし]/,'拍手').replace(/手を(?:たた|叩)(?:[くい]|いて)/,'拍手')}
 const active=tail.replace(/だけ|のみ/g,'').replace(/^(?:堂々と|丁寧に|きちんと|きっちり|改めて)(?=一礼|会釈|お[じ辞][ぎ儀])/,'')
 if(/(?:深く|深い|深々と)(?:礼|一礼|お[じ辞][ぎ儀]|頭を[下さ]げ)/.test(active))return {intent:{motion:'routine',plan:'curtain'},source:'direct'}
 const closing=closingPose(active)
 const row=closing?{motion:'routine',...closing}:/頷|うなず/.test(tail)?{motion:'routine',plan:'nod'}:simpleBeat(active)
 if(row?.plan)return {intent:row,source:'direct'}
}
