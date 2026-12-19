import {characterMoves} from '../src/authoring/character-actions.mjs'

// Match a named beat when revising an existing take. The initial proposal
// is classified from the whole scene, including nonliteral descriptions.
export const characterAliases=[
 ['knock',/^(?:ノック|のっく|コンコン|こんこん|扉を叩く|ドアを叩く)(?:する|して)?$/],
 ['plop',/^(?:尻もち|尻餅|しりもち|シリモチ)(?:をつく)?$/],
 ['comfort',/^(?:慰め|なぐさめ|励まし|励ます|手を差し伸べ)(?:る)?$/],
 ['refuse',/^(?:首振り|首を横に振る|イヤイヤ|いやいや|お断り|拒否)$/],
 ['worry',/^(?:頭を抱え[るて]?|絶望|後悔|苦悩)$/]
]
const count=/([0-9一二三四五六七八九十]+)(?:回(?!転)|度(?!目)|往復|発|つ|べん|遍)/
const left=/左(?!右|側の人|側の扉|方向の)|ひだり/
const right=/(?<!左)右(?!左|側の人|側の扉|方向の)|みぎ/
export function characterSettings(plan,s,current={}){
 const changes={}
 const hand=['plop','comfort','knock'].includes(plan)
 if(hand||plan==='refuse'){
  const key=hand?'hand1':'look1'
  if(left.test(s))changes[key]='left'
  else if(right.test(s))changes[key]='right'
  if(/反対(?:の手|から|側)|左右反転|逆(?:の手|から|向き|側|に)/.test(s))
   changes[key]=current[key]==='left'?'right':'left'
 }
 if(/ゆっくり|ゆったり|スロー|じっくり|遅[くめ]|のんびり/.test(s))changes.rate1='slow'
 else if(/速[くめ]|素早|すばや|高速|早[くめ]|さっと|急いで|せわし/.test(s))changes.rate1='fast'
 if(/小さ[くめな]|控えめ|軽[くめ]|弱[くめ]|浅[くめ]|そっと|やんわり|少しだけ|ちょっとだけ|静かに|かすか/.test(s))changes.size1='soft'
 else if(/大き[くめな]|深[くめ]|強[くめ]|力強|激し|豪快|全力|派手|大げさ|思い[き切]|精一杯|ドンドン/.test(s))changes.size1='strong'
 if(plan==='knock'||plan==='refuse'){
  const n=count.exec(s)?.[1]
  if(n&&!/^[一二三123]$/.test(n))return {error:(plan==='knock'?'ノック':'首振り')+'の回数は1〜3回から選べます。',choices:[]}
  if(n)changes.beats1=String(Number(n)||' 一二三'.indexOf(n))
  else if(plan==='knock'){
   if(/(?:[こコとト][んン]){3}/.test(s))changes.beats1='3'
   else if(/(?:[こコとト][んン]){2}/.test(s))changes.beats1='2'
   else if(/[こコ][んン](?:と|っ|$)|ひとつ/.test(s))changes.beats1='1'
  }
 }
 return {changes}
}

export function changeCharacter(s,current){
 if(!characterMoves.includes(current.plan))return
 const part=s.replace(/^(?:の|だけ|もう少し|ちょっと|もっと|さらに|今度は|そのまま|もうちょっと|最初に向く側[はを]|回数[はを]|方向[はを]|強さ[はを]|大きさ[はを]|速さ[はを])*/,'')
 if(!/^(?:[左右](?:の手|の腕|手|腕|方向|側)?(?:から)?|反対(?:側|から|の手)?|逆(?:側|向き|から|の手)?|左右反転|[一二三四五六七八九十\d]+(?:回|往復|度|べん|遍)(?:だけ)?|小さ[くめ]|大き[くめ]|浅[くめ]|深[くめ]|軽[くめ]|控えめ|強[くめ]|弱[くめ]|ゆっくり|ゆったり|速[くめ]|遅[くめ]|早め|素早く|スロー)(?:に|で|へ)?(?:して|変更して|変更|する|変えて)?$/.test(part))return
 if(current.plan==='refuse'&&/[腕手]/.test(part))return
 const {changes,error}=characterSettings(current.plan,part==='反対'?'反対側':part,current)
 if(error)return {error,choices:[]}
 if(Object.keys(changes).length)return {intent:{...current,...changes}}
}
