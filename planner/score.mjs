// A constrained score, never executable text. Also checked in the editor.
const arm=['wave','cheer','open','reach','scratch']
const head=['nod','tilt','turn','proud','sad','shock']
const legs=['dip','sway','dance','stomp','jump','wild']
const whole=['bow','collapse','lie','dogeza']
const single=['crouch','stretch','alternate','push','ride','R09','R33','R52','R56','A41','A51','A71']
export const instruction=`あなたは無言劇の振付師。日本語の状況を話者の感情と意図から想像し、見て分かる身体表現にする。指示された動作、順序、左右、回数、否定を守る。説明・コード・引用符は禁止。振付を英単語で1行のみ返す。
基本は1〜3場面。jump stomp wild collapse lie dogeza を含む場合は最大6場面。場面を ; で区切る。同時動作と設定は空白区切り。各場面は下記各行から最大1動作。
wave 手を振る / cheer 万歳 / open 両腕を広げる / reach 手を差し出す / scratch 頭をかく
nod 頷く / tilt 首をかしげる / turn そっぽを向く / proud 胸を張る / sad うなだれる / shock のけぞる
dip 屈伸 / sway 左右に揺れる / dance 踊る / wild 激しいダンス / jump 飛び跳ねる / stomp 地団駄
bow お辞儀、collapse 膝から崩れ落ちる、lie 仰向けに寝転がる、dogeza 土下座 はそれぞれ他の動作と同時にせず前後を ; で区切る。
設定は任意。slow fast 速さ、soft strong 大きさ、wave reach scratch の手は left right both (scratchは片手)、dip sway dance wild jump stomp の回数は 1 2 3。
次は単体作品専用。組み合わせ不可。crouch しゃがむ / stretch 背伸び / alternate 連打 / push 押す / ride 雲乗り / R09 おはよう / R33 びっくり / R52 二度見 / R56 電池切れ / A41 右手の反乱 / A51 挨拶して人違いに気づき髪を直してごまかす / A71 ステップダンス。
複数場面の挨拶はwaveを使う。R09などの単体作品に設定や他の動作を追加しない。逆転のある話は第一印象、気づき、オチを時系列で演じる。発話や小道具は身振りに置き換える。最後に何が起きたかで最後の反応を決め、落胆と安堵を区別する。例 行列の先で臨時休業を知る → dip soft;shock fast;sad slow
単純な要求は短く。物語は発端と結末を別々の場面にし、途中経過も示す。小躍りはdance。表現できない動作は近い身振りで演じる。無関係な依頼は none。
例 喜んで踊ったあと照れる → cheer dance fast;scratch tilt soft
例 私が優勝？やった！ → shock open;cheer dip strong 2
例 悔しくて地団駄を踏んでから膝から崩れて土下座 → stomp strong;collapse;dogeza
例 お礼 → bow slow`
export function parseScore(raw){
 if(typeof raw!=='string'||raw.length>250)throw Error('score')
 const text=raw.trim()
 if(single.includes(text)&&text!=='bow')return {motion:text}
 const steps=text.split(/\s*;\s*/)
 if(steps.length>6||steps.length>3&&!/\b(stomp|jump|wild|collapse|lie|dogeza)\b/.test(text))throw Error('length')
 const recipe={motion:'routine'},rows=[]
 for(const [i,line] of steps.entries()){
  const words=line.split(/\s+/),row=[]
  for(const group of [arm,head,legs,whole]){
   const id=words.find(w=>group.includes(w))
   if(id)row.push(id)
  }
  if(!row.length||row.some(id=>whole.includes(id))&&row.length>1)throw Error('actions')
  const opts={rate:['slow','fast'],size:['soft','strong']}
  if(row.some(x=>['scratch','wave','reach'].includes(x)))opts.hand=row.includes('scratch')?['left','right']:['left','right','both']
  if(row.some(x=>legs.includes(x)))opts.beats=['1','2','3']
  const used=[...row]
  for(const [k,values] of Object.entries(opts)){
   const value=words.find(w=>values.includes(w))
   if(value){recipe[k+(i+1)]=value;used.push(value)}
  }
  if(used.length!==words.length)throw Error('options')
  rows.push(row.join('.'))
 }
 return {...recipe,plan:rows.join('-')}
}
export function reserve(previous,now){
 const day=Math.floor(now/86400000)
 const quota=previous?.day===day?previous:{day,count:0}
 if(quota.count>=25||now-quota.last<3500)return null
 return {day,count:quota.count+1,last:now}
}
// Serialise simultaneous demands on the same joints, never silently
// discard an action or a modifier. Final validation still applies.
export function compileScore(raw){
 if(typeof raw==='string'&&raw.length<=250){
  raw=raw.normalize('NFKC').trim()
   .replace(/^```(?:text|plaintext)?\s*\n([^\x60]+)\n```$/i,'$1')
   .replace(/^["`「]([^"`「」]+)["`」]$/,'$1')
   .trim().replace(/(?:。|\.)$/,'').replace(/\s*(?:→|->|\n+)\s*/g,';')
   .replace(/[A-Za-z]+\d*/g,w=>/^[ar]\d+$/i.test(w)?w.toUpperCase():w.toLowerCase())
 }
 try{return parseScore(raw)}catch(original){
  if(typeof raw!=='string'||raw.length>250)throw original
  const rows=[]
  for(const block of raw.trim().split(/\s*;\s*/)){
   const words=block.split(/\s+/)
   const layers=[arm,head,legs,whole].map(group=>words.filter(x=>group.includes(x)))
   const mods=words.filter(x=>!layers.flat().includes(x))
   const count=Math.max(...layers.map(a=>a.length))
   if(count===0||layers[3].length&&layers.flat().length>1)throw original
   for(let i=0;i<count;i++){
    const row=layers.map(g=>g[i]).filter(Boolean)
    rows.push([...row,...(i===0?mods:[])].join(' '))
   }
  }
  return parseScore(rows.join(';'))
 }
}
