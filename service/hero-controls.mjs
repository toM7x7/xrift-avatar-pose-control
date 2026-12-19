import {routineText} from '../src/authoring/routine.mjs'

// A rotation direction and the supporting hand are independent.
// The avatar's left and right, not screen coordinates.
const noTurn=/回ら(?:ない|ず)|(?:スピン|回転|ひねり)(?:は|を|し)?(?:なし|なく|0|無し|要らな|いらな|ない|せず|付けず|しない|やめ|外|止め|抜き|不要)/
const turn=/[左右]?(?:[へに・のを])?(?:ぐるり|くるり|くるっ|クルッ|1回転|一回転|一周|1周|[一ひと]回り|ひと回り|ひとまわり|回[っるり転]|まわ[っるり]|スピン|ひね[っるり])/
const clock=/反時計|逆時計|時計(?:まわり|回り|方向)/
const handed=/([左右])(?:側)?(?:の)?(?:手|腕|ひざ|膝|拳|こぶし|掌|げんこつ|利き)/
const clearRole=/(?:オチ|ビーム|魔法|痛がる|手を振る)(?:は|を)?(?:やめ|なし|外|いらな|要らな|抜き)|真面目に|顔を(?:上|あ)げるだけ/
const options={hero:{stare:null,sting:'sting',burst:'burst'},kneel:{offer:null,vow:'vow'}}

export function heroOptions(plan,key,text){
 const patch={}
 const s=text.normalize('NFKC').toLowerCase().replaceAll('ひだり','左').replaceAll('みぎ','右')
 if(key&&Object.hasOwn(options[plan],key))patch.role1=options[plan][key]
 if(plan==='hero'){
  if(noTurn.test(s))patch.spin1=null
  else{
   const spin=s.replace(/([左右])(?:(?:の|側の)?(?:手|拳|膝|ひざ|こぶし|掌))/g,'手')
   const direction=spin.match(/([左右])(?:向き|方向|側)?(?:に|へ|の|を|で)?(?:[一1]|ひと|ぐる|くる|クル|回|まわ|スピン|ひね)|(?:回転|スピン|ひねり)(?:は|を)?([左右])/)
   if(clock.test(spin))patch.spin1=/[反逆]時計/.test(spin)?'left1':'right1'
   else if(direction||turn.test(spin))patch.spin1=direction?.slice(1).includes('右')?'right1':'left1'
  }
  if(/(?:より|もっと)?高[いくめ]|大(?:きく跳|ジャンプ)|高さを上げ|ハイジャンプ/.test(s))patch.size1='strong'
  else if(/低[くめい].{0,4}(?:跳|飛|ジャンプ)|(?:ジャンプ|高さ|飛び|跳躍).{0,5}低|控えめに|小さ(?:め|く)|低[くめい].{0,3}(?:三点|ヒーロー)|^低[くめ]/.test(s))patch.size1='soft'
  else if(/高さを?(?:標準|普通|戻)/.test(s))patch.size1=null
 }else{
  if(/長[めくい]|じっくり|ずっと|しばらく|たっぷり|待つ時間を伸/.test(s))patch.hold1='long'
  else if(/短[めくい]|一瞬|すぐ(?:に)?(?:立|戻)/.test(s))patch.hold1='short'
  else if(/長さを?(?:標準|普通|戻)/.test(s))patch.hold1=null
 }
 const side=s.replace(/(?:回転|スピン)(?:は|を)?[左右](?!の?(?:膝|拳|手))/g,'').replace(/([左右])(?:に|へ|の|で)?(?:[一1]回転|[一1]周|ひとまわり|回[るり]|くる|スピン|ひねり)/g,'回転')
 const which=side.match(handed)?.[1]??side.match(/(?:[手腕膝拳]|片膝|利き手|ひざ|着地)(?:だけ)?(?:は|を|が)[の方]?([左右])|([左右])(?:で$|にして$|に変え|に変更|で(?:着地|片膝|三点|ひざま)|$)/)?.slice(1).find(Boolean)
 if(which)patch.hand1=which==='左'?'left':null
 if(plan==='hero'&&/一瞬で|瞬[速間]的|電光石火/.test(s))patch.rate1='fast'
 else if(/ゆっくり|ゆったり|遅[めくい]|スロー|丁寧に|静かに/.test(s))patch.rate1='slow'
 else if(/素早|すばや|速[めくい]|早[めく]|急いで|さっと|サッと|俊敏|高速/.test(s))patch.rate1='fast'
 else if(/速さを?(?:標準|普通|戻)/.test(s))patch.rate1=null
 return patch
}
export function heroStep(key,s){
 const plan=key==='offer'||key==='vow'?'kneel':'hero'
 const props=Object.entries(heroOptions(plan,key,s)).filter(([,v])=>v!=null)
 return {motion:'routine',plan,...Object.fromEntries(props)}
}

const select=/([1-6一二三四五六])(?:つめ|つ目|番目|場面目|シーン目)|最初|冒頭|最後/
const fail=error=>({error,choices:[]})
export function reviseHero(text,current){
 const ids=current.plan.split('-')
 if(!ids.some(v=>v==='hero'||v==='kneel'))return
 if(/追加|挿入|前に|後に|足して|削除|取り消|キャンセル|変えない|そのまま$|教えて|文字|説明|画像|禁止/.test(text))return
 const match=text.match(select)
 const n=match?.[1]
 const at=n?(Number(n)||' 一二三四五六'.indexOf(n))-1:match?.[0]==='最後'?ids.length-1:match?0:-1
 const s=text.replace(select,'').replace(/^(?:の?だけ|は|を)/,'')
 if(select.test(s))return
 const named=/ヒーロー|着地|三点/.test(s)?'hero':/片[ひ膝]|跪|ひざまず/.test(s)?'kneel':null
 const hits=ids.flatMap((id,i)=>(at<0||i===at)&&(!named||named===id)&&/^(?:hero|kneel)$/.test(id)?[i]:[])
 if(!hits.length)return
 if(!named&&!match&&ids.length>1&&!/回転|スピン|痛[がい]|ビーム|魔法|オチ|忠誠|プロポーズ|膝|拳|手を差/.test(s))return
 const plan=ids[hits[0]]
 const role=plan==='hero'?(clearRole.test(s)?'stare':/ビーム|魔法|撃つ|波動|掌底|必殺/.test(s)?'burst':
  /痛[いがめ]|イタ|ギャグ|情けな|手を振って痛/.test(s)?'sting':null):
  /忠誠|誓[いう]|敬礼|胸[にへ]|騎士の礼/.test(s)?'vow':/差し出|差し伸|プロポーズ|求婚|エスコート/.test(s)?'offer':null
 const patch=heroOptions(plan,role,s)
 if(/反対の?(?:手|拳|膝)/.test(s))patch.hand1=current['hand'+(hits[0]+1)]==='left'?null:'left'
 if(!Object.keys(patch).length)return
 if(hits.length>1)return fail('どの場面を変えますか？「2場面目」のように番号で指定できます。')
 if(/なく|しない|禁止|ないで|やめ|なし|なしで|不要/.test(s)&&!(clearRole.test(s)||noTurn.test(s)))return
 if(/回転|スピン/.test(s)&&/[2-9二三四五六七八九](?:回|周)/.test(s))return fail('片膝で着地するジャンプは、今は左か右に1周まで回れます。')
 const intent={...current}
 for(const [key,value] of Object.entries(patch)){
  const field=key.slice(0,-1)+(hits[0]+1)
  if(value==null)delete intent[field]
  else intent[field]=value
 }
 return {intent,editing:true,note:routineText(intent)}
}
