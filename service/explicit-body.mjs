import {parseScore} from '../planner/score.mjs'

// Only complete, unambiguous descriptions enter the local compiler.
// Leave remaining contexts to the local scene models.
const lexicon=[
 ['wild',/激し(?:い|く)(?:ダンス|踊り|踊る|踊って|踊)|全力(?:で)?(?:ダンス|踊る|踊って)|激しめのダンス/],
 ['stomp',/(?:地団駄|じだんだ|地だんだ)(?:を?踏(?:んで|む|み))?/],
 ['jump',/ジャンプ|(?:飛び|跳び|とび)(?:跳ねる|跳ねて|跳ね|はねる|はねて|上がって(?:着地し)?|上がる)/],
 ['collapse',/(?:膝から|ひざから)?(?:崩れ落ちる|崩れ落ちて|崩れ落ち|崩れる|崩れて|へたり込む|へたりこんで)/],
 ['lie',/(?:仰向けに|床に)?(?:寝転がる|寝転んで|寝転ぶ|寝転がって|寝転がっ|横になる|横になって|寝そべる|寝そべって)/],
 ['dogeza',/土下座|どげざ/],['wave',/(?:左|右|両)?手を(?:振って|振り|振る|ふる)/],
 ['tilt',/小?首を(?:かし|傾)げ(?:て|る)/],
 ['cheer',/(?:両手で|左右の手で)?(?:バンザイ|万歳)|両(?:腕|手)を(?:上げて|上げる)/],
 ['open',/(?:両)?(?:手|腕)を広げ(?:て|る)/],['bow',/お辞儀|一礼|おじぎ/],
 ['turn',/そっぽを向(?:いて|く)/],['dip',/屈伸/],['dance',/ダンス|踊って|踊る/],
 ['nod',/(?:うなず|頷)(?:く|いて)/],['proud',/胸を張る|胸を張って/],['sad',/しょんぼり/]
]
export function explicitBody(text){
 if(typeof text!=='string'||text.length>80)return
 const s=text.normalize('NFKC').replace(/\s+/g,'').replace(/[。!]+$/,'')
  .replace(/(?<=[てで])(?:ほしい|欲しい|ちょうだい|ください)$/,'')
  .replace(/してね$/,'して').replace(/じだんだ|地だんだ/g,'地団駄')
 if(!s||/しない|せず|ずに|禁止|できない|やめ|ません|不要|以外/.test(s))return
 const gesture=s.replace(/^(?:ちょっと|少し|軽く|小さく)/,'')
 const soft=gesture!==s?{size1:'soft'}:{}
 const side=gesture.match(/^(?:小?首|頭)(?:を)?([左右])(?:側)?(?:に|へ)(?:かし|傾)げ(?:て|る|たい)$/)
 if(side)return {motion:'routine',plan:'tilt',look1:side[1]==='左'?'left':'right',...soft}
 const scratch=gesture.match(/^(?:([左右])手で)?頭を(?:か|掻)(?:いて|く|きたい)$/)
 if(scratch)return {motion:'routine',plan:'scratch',hand1:scratch[1]==='左'?'left':'right',...soft}
 if(/^(?:ぴょこぴょこ|ひょこひょこ|ぽよぽよ|ピョコピョコ)(?:と)?屈伸(?:を)?(?:して|する|したい)$/.test(gesture))
  return {motion:'routine',plan:'dip',beats1:'2',rate1:'fast',...soft}
 const sequence=s.replace(/^(?:一度|まず)(?=お(?:辞儀|じぎ)|会釈|手を|うなず|頷)/,'')
  .replace(/(?:片手|手)を振った(?:あと|後)に?/g,'手を振って→')
  .replace(/(?:をして|してから|して|(?<=て))[、,]?(?:続けて|引き続き|つぎに)/g,'→')
 const chunks=sequence.replace(/(地団駄を踏んで|寝転がって|寝転んで|崩れ落ちて|飛び跳ねて|踊って)(?=から|[、,]|最後に|次に|土下座|寝転|飛び跳|崩れ落|激し|ジャンプ|地団駄)/g,'$1→').split(/(?:してから|(?<=て)から|たあとに?|→|して[、,]?|次に|それから|最後に|[、,])/).filter(Boolean)
 const lines=[]
 for(let chunk of chunks){
  const row=[],mods=new Set()
  for(const part of chunk.split(/ながら|つつ|\+/)){
   let v=part.replace(/^(?:その後|そして|から)/,'').replace(/(?:ください|お願い|する|したい|した後|してほしい|したあと)$/,'')
   const modifiers=[[/ゆっくり/,'slow'],[/素早く|速く|勢いよく/,'fast'],[/大きく|高く|強く|力(?:いっぱい|一杯)(?:に)?/,'strong'],[/小さく|低く|軽く/,'soft']]
   for(const [re,key] of modifiers)if(re.test(v)){mods.add(key);v=v.replace(re,'')}
   v=v.replace(/([123一二三])回/,(_,n)=>{mods.add(({一:1,二:2,三:3})[n]??n);return ''})
   const found=lexicon.find(([,re])=>re.test(v))
   if(!found)return
   const [id,re]=found
   if(v.replace(re,'').replace(/^(?:て|で|し|を|から|って|する|して|た後|した後|したあと)$/,''))return
   if(id==='wave'&&/左|両|右/.test(v))row.push(v.includes('左')?'left':v.includes('両')?'both':'right')
   row.push(id)
  }
  lines.push([...row,...mods].join(' '))
 }
 if(!(lines.length>1&&lines.some(line=>/^(?:tilt|wave)\b/.test(line)))&&!lines.some(line=>/\b(stomp|jump|collapse|lie|wild|dogeza)\b/.test(line)))return
 if(lines.length===1&&/dogeza/.test(lines[0]))return
 try{return parseScore(lines.join(';'))}catch{return}
}
