// The base action already knows which knee to lift and which way to
// rotate. Only a synchronized gesture gets a place in that same scene.
const wave=/(?:お?(?:手|てて|腕)(?:の|を|で|だけ|だけを)?(?:小さく|元気に|大きく|軽く|左右に|ゆっくり|大げさに|ぶんぶん|一杯)?(?:[振ふ][っりる]|ひらひら|ふりふり|フリフリ|ぶんぶん|ぱたぱた)|[振ふ]る(?:手|腕)(?:は|が)|手振り|手ふり|手を揺ら|手を(?:上|挙)げて(?:挨拶|合図)|手(?:を|で)?(?:バイバイ|ばいばい)|おててをふ)/
const cast=/(?:波動[砲拳波]|衝撃波|気功|気弾|掌底|真空波|念力|かめはめ|ビーム|レーザー|光線|魔法弾|魔力弾|火球|(?:魔法|術|弾|魔力|エネルギー)(?:を|で)(?:う[つちっ]|降らせ|注[ぎぐい]|飛ば[しす])|エネルギー弾|手[の掌]?.{0,6}(?:放[つちっ]|押[すし]|発射)|両(?:腕|手)(?:を)?(?:正面|前[方]?)に?(?:つき|突き)出|(?:魔法|力|気|風|術|光|炎|球)を(?:前[方]?に)?(?:放[っつち]|撃[つちっ]|解放|押[しす]|打[ちつっ]|発射))/
const scramble=/(?:慌て|あわて|あたふた|おろおろ|オロオロ|あわあわ|ワタワタ|アタフタ|わたわた|じたばた|ジタバタ|バタバタ|ばたばた|[ばバ][たタ](?:つ[かいく]|付[かいく])|おっとっと|もが[くきい]|手足を泳がせ|パニック|バランスを(?:取|と[りるっ]|崩)|姿勢を(?:崩|立て直))/
// Label a two-hand block by the higher palm. No side specified
// means the left palm leads. A knee or the spin direction is separate.
export const shieldKeys=['shieldLeft','shieldRight']
const block=/(?:空中ガード|(?:両(?:の)?手|両掌|[左右]の?(?:手|腕))で(?:受け[と止]め|ガード|ブロック|守る)|(?:盾|バリ[アヤ]ー?|シールド|結界|ガード|防御)(?:に変更|にして|に変えて|でお願い|お願い|$)|(?:防御|防護|魔法|透明|バリ[アヤ])(?:の|な)?ドーム|(?:を|から|で)(?:せき[止と]め|防[ぎいぐ]|守[りるっ]|[さ遮]え?ぎ|遮断|かば[ういっ]|庇[いうっ])|(?:攻撃|拳|手|足|パンチ|体当たり|キック|陣地)(?:を|から|に対して).{0,7}(?:防御|防ぐ|守る|ガード|ブロック|受け止め)|ガード(?:する|して|姿勢|ポーズ|に入|の構え|$)|防御(?:した|して|する|姿勢|ポーズ|の構え|$)|バリ[アヤ]ー?を?(?:張[るっり]|は[るっり]|作[りるっ])|(?:盾|防御壁|結界|シールド)(?:を|の)?(?:張[るっり]|は[るっり]|作[りるっ]|構え)|身を守[るりっ]|攻撃を防[いぎぐ])/
const beat=/(?:[羽翅]ばた|はばた|ハバタ|羽搏)(?:[かきくけいこ]|[イキクケ])|(?:両腕|両翼|羽根?|翼)(?:を|で)?(?:一緒に|大きく|ゆっくり)?(?:上下|上げ下げ|動かして飛ぶ)|(?:鳥|あひる|アヒル|ペンギン|チョウ|蝶|天使|ドラゴン|コウモリ)(?:みたいに|のように|の)(?:大空を|空を)?飛(?:[ぶびん]|翔)|(?:腕|手)だけで(?:空を)?飛|(?:ハネ|はね|両翼|つばさ|翼|羽(?:根)?)(?:を|で|のように)?(?:[ぱパばバ][たタさサ]|動か|はためか|広げて飛)|(?:両翼|翼|羽(?:根)?)(?:で|を使い|を使って)(?:空気|風)(?:を|に)(?:下に)?押し下げ|(?:空気|風)(?:を|に)(?:脇まで|真下|下[へに]?)(?:押[しす]|送[るっ])|(?:両腕|両手|腕)(?:の力|を使って|だけ)?で?(?:空を)?飛[ぶびべん]/
const clearBlock=/(?:盾|シールド|防御|ガード|結界|バリ[アヤ]ー?|羽ばたき|はばたき|羽ばたくの?)(?:だけ|だけを|を|は|も)?(?:なし|無し|やめ|外|しない|解除|[い要]らない|消[しす]|抜き|削除|不要)|(?:羽ばた|はばた)か(?:ず|ない)|(?:シールド|結界|バリ[アヤ]ー?)を(?:張ら|出さ)(?:ず|ない)/
export function shieldSide(text,current){
 if(armOnce.test(text)&&shieldKeys.includes(current))
  return current==='shieldLeft'?'shieldRight':'shieldLeft'
 const high=text.match(/([左右])の?(?:手|腕)(?:を|は|だけ)?(?:少し|もっと)?(?:高[くめ]|上に|上げ|たかく)/)
 if(high)return high[1]==='右'?'shieldRight':'shieldLeft'
 const side=gestureArm(text)
 if(side==='right')return 'shieldRight'
 if(!side&&shieldKeys.includes(current))return current
 return 'shieldLeft'
}
const cancel=/何も(?:振ら|ふら)ない|(?:(?:お?手[振ふ]り|魔法|攻撃|あいさつ|挨拶)も){1,4}(?:なし|無し|[い要]らない|不要)(?:で)?|(?:挨拶|手振り|お手振り|手の動き|浮遊中の動作|上半身の動き|両手|魔法|攻撃|手を振るの|慌てるの)(?:は|を|だけ|だけを)?(?:なし|無し|外[しす]|やめ|しない|[い要]らない|不要)|(?:手|腕)(?:を|は|も)?(?:振らず|振らない|ふらず|ふらない|動かさず|動かさない)|(?:魔法|攻撃|ビーム|気弾|光線)(?:を|は)?(?:放た|撃た|出さ|し)(?:ず|ない)|慌てず|慌てない|浮遊だけ|ただ浮く/
// Remove only the instruction negating the gesture. Other prohibitions
// (e.g. "手を振らずに浮遊もしない") still apply to the entire request.
export const withoutSignal=text=>text.replace(cancel,'').replace(clearBlock,'')
const arm=/(?:左(?:も|手と)右|右(?:も|手と)左|左右(?:の)?|[両右左](?:方の?|の)?|両方の?)(?:手(?!前)|腕)|(?:振る|使う)?(?:手|腕)(?:の方)?[はが](?:左|右|両方)/
export const armOnce=/(?:反対|逆)(?:側)?の?(?:腕|手)/
const greeting=/(?:挨拶|あいさつ|チャオ|合図|振るのは|振るのが|やっほ|バイバイ|ばいばい|こんにちは|おはよう|ごきげん|ハロー|またね|さよなら|歓迎|やあ|ちわっ)/
const sideLabels={左:'left',右:'right',両:'both'}
export function gestureArm(text){
 const label=text.match(arm)?.[0]
 if(!label)return
 return /両/.test(label)||/右/.test(label)&&/左/.test(label)?'both':sideLabels[label.match(/[左右]/)?.[0]]
}
export function dropArmWords(text){
 return text.replace(/右にも左にも|左にも右にも|左右に(?=(?:グラ|ぐら|ふら|ふり|揺|飛び|動))/g,'').replace(armOnce,'').replace(new RegExp(arm.source,'g'),'')
}
const waveKeys=['left','right','both']
export function explicitSignal(text,current){
 if(cancel.test(text)||clearBlock.test(text))return null
 if(shieldKeys.includes(current)&&(armOnce.test(text)||/^(?:[左右]の?(?:腕|手))(?:に|にして|で|を上に|に変更|に変えて)?$/.test(text)))return shieldSide(text,current)
 if(block.test(text)||/^(?:ガード|防御|盾|バリ[アヤ]ー?|結界|シールド)(?:は|を|の)?[左右]の?(?:手|腕)(?:で|にして|を上に)?$/.test(text))return shieldSide(text,current)
 if(beat.test(text))return 'flap'
 if(cast.test(text))return 'pulse'
 if(scramble.test(text))return 'flail'
 const hand=gestureArm(text)
 if(armOnce.test(text)&&['left','right'].includes(current))return current==='left'?'right':'left'
 if(wave.test(text)||greeting.test(text)&&(hand||/片手|片腕/.test(text))||hand&&waveKeys.includes(current))
  return hand??(waveKeys.includes(current)?current:'right')
}

// Only a matching gesture can be cleared, regardless of whether a
// dedicated removal command or the general scene editor receives it.
export function matchesSignal(part,action){
 if(!action)return false
 if(/ガード|結界|シールド|バリ[アヤ]|盾|防御/.test(part))return shieldKeys.includes(action)
 if(/羽ばた|はばた/.test(part))return action==='flap'
 if(/魔法|ビーム|攻撃|気弾|光線/.test(part))return action==='pulse'
 if(/慌て/.test(part))return action==='flail'
 if(/[振ふ][りるら]|挨拶|あいさつ/.test(part))return waveKeys.includes(action)
 return true
}
export const missingSignal='その場面に指定の動作はありません。浮遊中の動作は「手の動きなし」で外せます。'
export function signalEdit(text,previous){
 const key=explicitSignal(text,previous?.signal1)
 if(key!==undefined)return key
 if(previous&&/^(?:浮遊中に|空中で|上半身[をは]?)?(?:片手|右手|左手|両手|両腕)(?:に|にして|で|を振る|に変更|に変えて)?$/.test(text))
  return gestureArm(text)??'right'
}
// Only a complete, scoped deletion is allowed through the general
// negative-instruction guard. Do not turn a prohibition into a command.
export const clearSignal=/^(?:浮遊中|空中|ホバリング中)?(?:の|は)?(?:(?:上半身の動き|手の動き|浮遊中の動作|盾|ガード|防御|結界|シールド|バリ[アヤ]ー?|羽ばたき|はばたき|お?手[振ふ]り|手を[振ふ]るの|慌てるの|魔法|挨拶)(?:だけ|だけを|を|は)?(?:なしで?|無しで?|解除(?:して)?|やめて?|外[すし]て?|消[すし]て?|不要|しないで?|削除して?)|(?:羽ばた|はばた)か(?:ずに?|ないで?)|(?:腕|手)を?(?:振ら|ふら|動かさ)ないで?|ただ浮[くい]て?|浮遊だけ)(?:にして|でいい|に変更)?$/
export function overTime(text){
 return /(?:→|⇒|それから|その[後あ]|次に|着地|てから|でから|終(?:了|わ|え)|最後[には]|[ただしの](?:後(?!ろ)|直後|あと)|て続いて|たら(?:地面|次に)|浮遊して(?:手を|[左右両]手を)|手を振って(?:から)?(?:浮遊|飛ぶ)|空中技のあと)/.test(text)
}
export const unsupportedWhile=/(?:走り|拍手し|踊り|パンチし|お辞儀し|キックし|横揺れし|円を描き)ながら|(?:ながら|たまま|つつ|中に|中で)(?:少し|軽く|大きく|激しく)?(?:踊|拍手|手拍子|両手を[打た叩]|お辞儀|ダンス|拳を振|キック)/
