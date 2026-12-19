import {mimeMoves} from '../src/authoring/mime.mjs'

const effort=/力[強い]|全力|力を[込こ]|強[くめ]|大き[なくめ]|がっつり|しっかり|思いき|思い切|激し|必死/
const count=/([0-9一二三四五六七八九十]+)(?:回(?!転)|度(?!目))/
export function mimeSettings(plan,s,current={}){
 const patch={}
 if(/ゆっくり|ゆったり|スロー|遅[くめ]|のんびり/.test(s))patch.rate1='slow'
 if(/素早|すばや|すぐに|速[くめ]|早め|さっと|サッと|急いで/.test(s))patch.rate1='fast'
 if(effort.test(s)||plan==='dodge'&&/深[くめ]|低[くめ]/.test(s))patch.size1='strong'
 if(/小さ[くめ]|控えめ|そっと|やさしく|軽[くめ]|弱[くめ]|浅[くめ]|ちょっとだけ/.test(s))patch.size1='soft'
 if(plan==='brace'||plan==='dodge'){
  const key=plan==='brace'?'hand1':'look1'
  const side=s.match(/([左右])(?![右左]|から|側から|の敵|の相手|方向から|手前)/)
  if(side)patch[key]=side[1]==='左'?'left':'right'
  if(/反対|逆(?:側|方向|の手|に)|入れ替|反転/.test(s))patch[key]=current[key]==='left'?'right':'left'
 }
 const n=s.match(count)?.[1]
 if(n){
  if(plan!=='wall'&&plan!=='flutter'||!(/^[一二三123]$/).test(n))
   return {error:'回数を選べるのは壁押しと地上の羽ばたきです。1〜3回を指定できます。',choices:[]}
  patch.beats1=String(Number(n)||' 一二三'.indexOf(n))
 }
 return {patch}
}
export function changeMime(s,current){
 if(!mimeMoves.includes(current.plan))return
 const part=s.replace(/^(?:の|だけ|もう少し|ちょっと|少し|もっと|さらに|今度は|そのまま|一番|もうちょっと|高く構える手は|回数[はを]|方向[はを]|強さ[はを]|大きさ[はを]|速さ[はを])*/,'')
 if(!/^(?:[左右](?:の手|の腕|手|腕|方向|側)?(?:を上(?:に)?|から)?|反対(?:側|方向|の手)?|逆(?:側|方向|の手)?|左右反転|[一二三四五六七八九十\d]+回(?:だけ)?|小さ[くめ]|大き[くめ]|浅[くめ]|低[くめ]|深[くめ]|軽[くめ]|控えめ|強[くめ]|弱[くめ]|ゆっくり|ゆったり|速[くめ]|遅[くめ]|早め|素早く|スロー)(?:に|で|へ)?(?:して|変更して|変更|する|変えて)?$/.test(part))return
 if(current.plan==='dodge'&&/[腕手]/.test(part)||current.plan==='brace'&&/方向|[左右]へ/.test(part))return
 const {patch,error}=mimeSettings(current.plan,part,current)
 if(error)return {error,choices:[]}
 if(Object.keys(patch).length)return {intent:{...current,...patch}}
}
