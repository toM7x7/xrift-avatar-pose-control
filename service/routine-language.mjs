import {actions,validateRoutine} from '../src/authoring/routine.mjs'
import {classifyPhrase} from './character-model.mjs'
import model from './routine-ja.json' with {type:'json'}

const names=new Map(Object.entries(actions).map(([id,name])=>[name,id]))
const cues={
 wave:/(?:手|て).*(?:振|ふ|ひらひら)|バイバイ/,
 bow:/辞儀|おじぎ|一礼|礼を|ぺこ|会釈|頭を下げ/,
 open:/広げ|開[くい]|歓迎|迎え/,cheer:/万歳|バンザイ|ばんざい|両.*上げ/,
 nod:/うなず|頷|こくり|うんうん|首を縦/,tilt:/首.*(?:かしげ|傾)|顔.*傾/,
 scratch:/頭.*(?:か[くい]|掻|ポリポリ|ぽりぽり)/,
 reach:/(?:手|腕).*(?:前|差し出)/,dip:/屈伸|スクワット|膝|上下|弾|ぴょんぴょん/,
 sway:/左右|横揺れ|横に揺/,dance:/踊|ダンス|おど/
}
const fail={error:'組み合わせを確認してください。例「左手を振りながら屈伸して、最後にお辞儀」。同じ部位の動きは順番に指定できます。'}
const marker=/→|\+|ながら|つつ|てから|た後|たあと|その後|次に|最後に|それから|(?:って|して|げて|いて)[、,]/
function identify(phrase){
 const core=phrase.replace(/振っ$/,'振る').replace(/^(?:嬉しそうに|楽しそうに|照れくさそうに|元気に)/,'').replace(/(?:右|左|両)の?(?:手|腕)で頭/,'頭').replace(/(?:右|左|両)の?手を(?:振|ふ)/,'手を振')
  .replace(/^(?:右|左|両)手を前/,'手を前')
 const exact=names.get(core)
 if(exact)return exact
 const id=classifyPhrase(model,core)
 if(!id||!cues[id]?.test(phrase))return
 const matches=Object.keys(cues).filter(k=>cues[k].test(phrase))
 if(matches.some(k=>k!==id))return
 return id
}
// A literal short direction wins over emotional associations, even when a
// word such as nod looks like encouragement to the language model.
export function directedGesture(text){
 const s=text.normalize('NFKC').replace(/\s/g,'').replace(/(?:ください|ほしい)?[!。]*$/,'')
 const intent={motion:'routine'}
 const parts=s.split(/てから[、,]?|それから|その後に?|続いて|→/)
 if(parts.length>3||parts.some(x=>!x))return
 const rows=[]
 for(const [i,part] of parts.entries()){
  const j=i+1
  const core=part.replace(/^[、,]/,'').replace(/その場で|ゆっくり|ゆったり|素早く|速く|小さく|ちょこんと|軽く|大きく/g,'')
  const jump=core.match(/^(?:([一二三123])回)?(?:跳(?:んで|ぶ)|ジャンプ(?:し|する|して)?)$/)
  if(/^(?:うなず|頷)(?:く|い|いて|き)$/.test(core))rows.push('nod')
  else if(/^首を(?:傾|かし)げ(?:て|る)?$/.test(core))rows.push('tilt')
  else if(parts.length>1&&/^(?:両)?(?:手|腕)を(?:広げ|開い)(?:る|て)?$/.test(core))rows.push('open')
  else if(parts.length>1&&/^(?:左|右|両)?手を[振ふ](?:る|っ|って)$/.test(core)){
   rows.push('wave')
   const side=({左:'left',右:'right',両:'both'})[core[0]]
   if(side)intent['hand'+j]=side
  }else if(parts.length>1&&/^(?:お辞儀|おじぎ|一礼|会釈)(?:し|して|する)?$/.test(core))rows.push('bow')
  else if(parts.length>1&&jump){
   rows.push('jump')
   if(jump[1])intent['beats'+j]=String(Number(jump[1])||' 一二三'.indexOf(jump[1]))
  }else return
  const slow=/ゆっくり|ゆったり/.test(part),fast=/速く|素早く/.test(part)
  const soft=/ちょこんと|軽く|小さく/.test(part),large=part.includes('大きく')
  if(slow&&fast||soft&&large)return
  if(slow||fast)intent['rate'+j]=slow?'slow':'fast'
  if(soft||large)intent['size'+j]=soft?'soft':'strong'
 }
 if(parts.length>1&&!rows.includes('jump'))return
 intent.plan=rows.join('-')
 validateRoutine(intent)
 return {intent,source:'direct'}
}

export function readRoutine(text){
 const v=text.normalize('NFKC').replace(/(?:ひざ|膝)を曲げ(?=ながら|つつ)/g,'屈伸し').replace(/\s/g,'').replace(/[!。?]+$/,'')
 if(!marker.test(v)||/BPM|テンポ[0-9]|歩|しゃが|待機|スクワット|土下座|腕を下ろ|あとで/i.test(v))return
 // A comma after an arm direction usually describes a single styled action.
 if(!/[→+]|てから|最後に|その後|次に|それから/.test(v)&&
    /(?:広げ|開い|前に出|上げ)/.test(v)&&!/(お辞儀|うなず|かしげ|頭をか)/.test(v))return
 const sentences=v.split(/(?:てから|た後に?|たあとに?|→|(?:その後|次に|最後に|それから)|(?<=って|して|げて|いて)[、,])/).map(s=>s.replace(/^[、,]+|[、,]+$/g,'')).filter(Boolean)
 const groups=sentences.map(s=>s.split(/(?:ながら|つつ|\+)/).map(x=>x.replace(/^[、,]+|[、,]+$/g,'')))
 if(groups.flat().length<2||!groups.flat().some(x=>Object.values(cues).some(re=>re.test(x))))return
 if(/ない|やめ|禁止|せず|ずに|しなく|ません|不要|だけど|代わり|ストップ|片足|ジャンプ|飛[ぶびん]|跳|拍手|歩|前屈|側屈|土下座|逆立ち|しゃが|回転|宙返り|ピース|連弾|筋斗雲|かめは|抱え|投げ|蹴|ボール|大玉|同時に/.test(v))return
 const intent={motion:'routine'},steps=[]
 for(const [i,group] of groups.entries()){
  const j=i+1,row=[]
  for(const raw of group){
   let s=raw.replace(/^[、,]|[、,]$/g,'')
   const modifiers=[['rate',/ゆっくり|ゆったり|遅く/g,'slow'],['rate',/速く|早く|素早く/g,'fast'],
    ['size',/大きく|深く|強く|激しく/g,'strong'],['size',/軽く|小さく|浅く|控えめに/g,'soft']]
   for(const [key,re,val] of modifiers){
    if(!s.match(re))continue
    if(intent[key+j]&&intent[key+j]!==val)return fail
    intent[key+j]=val;s=s.replace(re,'')
   }
   const n=s.match(/([123一二三])回/)
   if(n){
    if(intent['beats'+j])return fail
    intent['beats'+j]=String(Number(n[1])||' 一二三'.indexOf(n[1]))
    s=s.replace(n[0],'')
   }
   if(/[0-9]|回|秒|度/.test(s))return fail
   const id=identify(s)
   if(!id)return /→|\+|最後に|次に|それから/.test(v)?fail:undefined
   const hand=s.match(/(左|右|両)の?(?:手|腕)/)?.[1]
   if(hand&&['wave','reach','scratch'].includes(id))intent['hand'+j]=({左:'left',右:'right',両:'both'})[hand]
   else if(hand&&hand!=='両')return fail
   row.push(id)
  }
  steps.push(row.join('.'))
 }
 intent.plan=steps.join('-')
 try{validateRoutine(intent)}catch{return fail}
 return {intent,source:'suggestion'}
}
