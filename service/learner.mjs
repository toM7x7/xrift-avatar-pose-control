import {examples} from './examples.mjs'

// This classifier may suggest one family. The editor validates every modifier
// separately and asks for confirmation before using a suggestion.
const moves=text=>/歩|移動|前進|進ん|進む|前へ|前に行|忍び足/.test(text)
export function normalizeExample(text){
 if(typeof text!=='string'||text.length>160)return ''
 const value=text.normalize('NFKC').replace(/\s+/gu,'').replace(/[。!]+$/u,'')
 if(!value||value.length>80)return ''
 if(/パス(?:で|する|して|$)|取り消|取消|中止|マイナス|プラス|セット|回目|回おき|度おき|回ずつ/.test(value))return ''
 // Never learn an unsafe fallback from a correction. Prefer abstaining when
 // negation, sequencing or an incompatible action can change the meaning.
 if(/ない|ナイ|無い|ぬ$|いらん|まんで|せんで|なく|やらん|無く|禁止|イヤ|嫌|ません|ずに|ず$|やめ|止めてほしい|せず|なし|ダメ|だめ|不要|違う|以外|キャンセル|したくな|べからず|するな|歩くな|立つな|むな$|伸な$/.test(value))return ''
 if(/から|た後|たあと|次に|続けて|その後|それから|そして|終わったら|つぎに|または|それとも|もしくは|あるいは|[。!?／/→]/.test(value))return ''
 if(/ジャンプ|走|座|すわ|飛|跳|寝|踊|拍手|手を振|手をふ|手を[上挙]|お辞儀|おじぎ|拾|回転|キック|蹴|滑|ダンス|スキップ|敬礼|ピース|バイバイ|ターン|ダッシュ|転が|抱っこ|ひね|捻|ウ[ィイ]ンク|あくび/.test(value))return ''
 if(moves(value)&&/立[ちつっ]|直立|屈伸|連打|待機|静止/.test(value))return ''
 if(/(?:立ち待機|直立|立って|立つ|しゃがみ待機|屈伸|しゃがむ|かがむ|忍び足)(?:と|、|,|して|しながら|しつつ)(?:立|直立|しゃが|屈伸|かが|忍び足)/.test(value))return ''
 const counts=value.match(/[-+.0-9〇零一二三四五六七八九十百千万]+[回度]/g)??[]
 if(/[−‐―ー][0-9]+[回度]/.test(value))return ''
 if(counts.length>1||counts.some(n=>!/^([1-8一二三四五六七八])[回度]$/.test(n)))return ''
 return value.replace(/[、,]/g,'')
}

// Sparse character TF-IDF. Include unseen grams in the query norm so a long
// unsupported instruction cannot score 1 from just a single matching word.
function grams(text){
 const terms=new Map()
 for(let n=1;n<=3;n++)for(let i=0;i<=text.length-n;i++){
  const key=text.slice(i,i+n)
  terms.set(key,(terms.get(key)??0)+1)
 }
 return terms
}

export function createLearner(extra=[]){
 const labels=new Map()
 const personal=new Set()
 for(const [motion,phrases] of Object.entries(examples)){
  for(const phrase of phrases){
   const text=normalizeExample(phrase)
   if(text)labels.set(text,motion)
  }
 }
 if(Array.isArray(extra))for(const item of extra){
  const text=normalizeExample(item?.text)
  if(text&&typeof item.motion==='string'&&Object.hasOwn(examples,item.motion)){
   labels.set(text,item.motion);personal.add(text)
  }
 }
 const docs=[...labels].map(([text,motion])=>({motion,terms:grams(text),custom:personal.has(text)}))
 const df=new Map()
 for(const {terms} of docs)for(const key of terms.keys())df.set(key,(df.get(key)??0)+1)
 function weight(terms){
  let sq=0
  for(const [key,freq] of terms){
   const idf=1+Math.log((docs.length+1)/(1+(df.get(key)??0)))
   const v=(1+Math.log(freq))*idf*(key.length===3 ? .65 : 1)
   terms.set(key,v);sq+=v*v
  }
  const length=Math.sqrt(sq)
  for(const [key,v] of terms)terms.set(key,v/length)
  return terms
 }
 for(const doc of docs)weight(doc.terms)
 function predict(input){
  const text=normalizeExample(input),reject={motion:'reject',score:0}
  if(!text)return reject
  const known=labels.get(text)
  if(known)return known==='reject'?reject:{motion:known,score:1}
  const query=weight(grams(text))
  const best=new Map()
  let closest=0,personalMatch=false
  for(const {terms,motion,custom} of docs){
   let cosine=0
   for(const [key,v] of terms)cosine+=v*(query.get(key)??0)
   if(cosine>closest){closest=cosine;personalMatch=custom}
   best.set(motion,Math.max(cosine,best.get(motion)??0))
  }
  const [[motion,score],[,second]=[null,0]]=[...best].sort((a,b)=>b[1]-a[1])
  if(motion==='reject'||score<.29||score-second<.065)return reject
  // Do not silently turn a request to move into a stationary pose.
  if(motion!=='walk'&&moves(text))return reject
  return {motion,score:Math.min(1,score),personal:personalMatch}
 }
 return {predict,lookup:text=>labels.get(normalizeExample(text))}
}
