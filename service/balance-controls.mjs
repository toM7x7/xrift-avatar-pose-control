import {applyChanges} from './controls.mjs'
import {routineText} from '../src/authoring/routine.mjs'
import {aerialMoves} from '../src/authoring/aerial.mjs'
import {balanceOptions,balanceStyle,noCircles,noBrake} from './balance-language.mjs'
import {balanceWords} from './balance-features.mjs'

const pick=/^(?:([1-6一二三四五六])場面目|最後|最初|冒頭)(?:だけ|の|は|を)?/
const recovery=/おっとっと|よろけ|ふらつ|傾[けきい]|立て直|踏みとど|踏ん張|体勢|バランス|制動|ブレーキ|腕を回|腕の回転|腕[をは]ぐるぐる|ぐるぐる腕|腕が風車|風車|転びかけ|戻[しるり]|着地後|着地の後/
const clear=/(?:腕[をは]?(?:ぐるぐる|回[さすいし])?|風車|ブレーキ|制動|腕の回転)(?:の動き)?[をはに]?(?:やめ|外し|なし|無し|抜き|不要|しない|せず|いらな|止め)/
const invalid=error=>({error,choices:[]})

export function balanceGuide(r){
 const ids=r?.plan?.split('-')
 const i=ids?.indexOf('balance')??-1
 if(i<0)return
 const airborne=ids[i-1]==='jump'||aerialMoves.includes(ids[i-1])
 const turn=['airspin','spinkick','airdash'].includes(ids[i-1])
 const lead=turn?'空中の向きと、着地後に傾く側を別々に調整できます。':airborne?'最後の着地から続けて立て直します。':'傾く側は演じる人から見た左右です。'
 return lead+({wheel:'両腕を交互に回します。',brake:'腰を落として勢いを止めます。'}[r['role'+(i+1)]]??'両腕でつり合いを取り、姿勢を戻します。')
}

export function balanceReplies(r){
 const ids=r?.plan?.split('-')??[]
 const j=ids.indexOf('balance')+1
 if(!j)return
 const role=r['role'+j]
 const choices=[role==='wheel'?'腕を回さず自然に':'腕をぐるぐる回す',role==='brake'?'普通に踏みとどまる':'急ブレーキに', '反対側に傾けて']
 return choices.map(s=>ids.length===1?s:j+'場面目を'+s)
}

// Never let "lean the other way" reverse an earlier airborne spin.
// A generic edit to a multi-beat routine belongs to editScenes.
export function reviseBalance(text,r){
 const ids=r?.plan?.split('-')??[]
 if(!ids.includes('balance'))return
 const line=balanceWords(text)
 if(/追加|挿入|削除|取り消|(?<!着地)後に|の前|足して|変えない|教えて|禁止|しないで|[→⇒]|してから|のあとに|検索|どういう|何ですか|やり方|[7-9七八九十]場面目|\d{2,}場面目/.test(line))return
 const hit=line.match(pick)
 const target=hit?.[1]?Number(hit[1])||' 一二三四五六'.indexOf(hit[1]):hit?.[0]?.startsWith('最後')?ids.length:hit?1:0
 const matches=ids.flatMap((id,i)=>id==='balance'&&(!target||target===i+1)?[i+1]:[])
 if(!matches.length)return
 const s=line.replace(pick,'').replace(/^を/,'')
 if(!s||pick.test(s)||/ジャンプ|空中|飛[びぶ]|跳び|スピン|[左右](?:回り|[腕手脚足])|蹴[りっ]|礼|拍手|[片両]膝|腕立|ダンス|踊[るっ]|[手腕]を振|[0-9一二三四]回|回転(?!を(?:止|やめ))/.test(s.replace('腕の回転','風車')))return
 if(!hit&&ids.length>1&&!recovery.test(s))return
 if(matches.length>1)return invalid('立て直す場面が複数あります。「2場面目」のように番号を入れてください。')
 const j=matches[0],patch={}
 const {look,size,rate}=balanceOptions(s)
 if(/反対|逆[側向に]|左右[入反]|ミラー/.test(s))patch['look'+j]=r['look'+j]==='left'?'right':'left'
 else if(look)patch['look'+j]=look
 if(size)patch['size'+j]=size
 if(rate)patch['rate'+j]=rate
 const role=balanceStyle(s)
 if(role&&role!=='catch')patch['role'+j]=role
 else if(noCircles.test(s)||noBrake.test(s)||clear.test(s)||role==='catch'||/普通|自然|通常|最初の形/.test(s))
  patch['role'+j]=null
 else if(/風車|コミカル|漫画|ギャグ|おどけ|ばたばた|腕.{0,4}ぐるぐる/.test(s))
  patch['role'+j]='wheel'
 else if(/sf|ゲーム|メカ|ロボ|急制動|反重力/.test(s))patch['role'+j]='brake'
 if(!Object.keys(patch).length)return
 if(/やめ|なし|いらな|せず|ないで|しない|なくて|ずに/.test(s)&&!noCircles.test(s)&&!noBrake.test(s)&&!clear.test(s))return
 const intent=applyChanges(r,patch)
 return {intent,editing:true,note:routineText(intent)}
}
