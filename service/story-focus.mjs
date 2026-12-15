// Short Japanese reactions are easy to lose behind their longer setup.
// Keep event cues separate from explicit reactions and rank within a clause.
const reactions=[
 ['anger',/悔し|腹が立|怒り|腹(?:が|を|の虫が)立|すね[たる]|拗ね|ふてくされ|不貞腐れ|むくれ|激怒|[ムむ][カか][ムむ][カか]|ぷんぷん|カンカン|許せない|激おこ/],
 ['sad',/絶望|しょんぼり|落胆|悲し|がっくり|うなだれ|消沈|気が重|憂鬱|憂うつ|ゆううつ|ブルーな気分|どん底|沈んで|しょげ|へこん|しおしお|うなだれ/],
 ['shy',/照れ|恥ずかし|赤面/],
 ['awkward',/気まず|赤っ恥|人違い|知らない人|別人|勘違いに気|ごまか|取り繕|そっくりさん/],
 ['confused',/困り|困惑|頭を抱え|手こず|首を(?:ひね|捻)|悩ん|はてな|ハテナ|首を(?:傾|かし)げ|[「『]\?+[」』]/],
 ['thanks',/感謝|ありがと|お礼/],
 ['sorry',/謝罪|謝り|おわび|お詫び|申し訳|ごめん/],
 ['pride',/ドヤ|どや|得意げ|得意顔|鼻高々|鼻が高|誇らし|自慢|自信満々/],
 ['joy',/大喜び|大はしゃぎ|歓喜|狂喜|大好評|勝ち越|やった[ーぁ]/],
 ['shock',/驚[きいく]|度肝|血の気|肝を冷や|心臓が止ま|仰天|ビクッ|びっくり|大慌て|真っ青|青ざめ|目を疑|ええっ/],
 ['party',/ノリノリ|ビートに乗|リズムに乗|フィーバー|大興奮|お祭り騒ぎ/],
 ['nervous',/ガチガチ|緊張|自信(?:が)?な[いさく]|おどおど|オドオド|びくびく|ドキドキ|そわそわ/],
 ['relief',/安堵|ひと安心|ほっとした|ホッと/],
 ['greet',/やっほ|ヤッホ|おはよう|こんにちは|手を[振ふ]って/],
 ['farewell',/バイバ[ーァ]?イ|ばいば[ーぁ]?い|見送[っる]|お別れ|また会おう/],
 ['agree',/賛同|賛成|同意する|そのとおり|おっしゃる通り/],
 ['support',/頑張れ|がんばれ|いけ[ーぇっ]|応援|ファイト/],
 ['tired',/気力(?:が(?:な|残ってな)|ゼロ)|力尽き|燃え尽き|くたくた|くたっと/]
]
const imagery=[
 ['spring',/飛び出|(?:吹き出[すし]|噴き出).{0,12}(?:勢い|垂直に|空へ|真上)|はじけ|弾け|ぴちぴち|跳ね返|跳ねちゃ|スプリング|バネ|熱[いく]床|(?:足|地面|床).{0,6}(?:アツアツ|激熱|熱々|熱く|熱い)/],
 ['welcome',/(?:花|羽|つぼみ|蕾|翼).{0,10}(?:開|ひら|広|拡)/],
 ['float',/振り子|ゆらゆら|なびく|しなる|漂う|ふわふわ|クラゲ|くらげ|たゆた|浮遊/],
 ['pride',/偉業|大手柄|天下を取|頂点に立/],
 ['shock',/あるはず(?:の|が)ない|いるはず(?:の|が)ない|聞いてない|初耳/],
 ['party',/お祭り|フェス|盆踊り/],
 ['tired',/成仏|とろけ|魂が抜|糸が切れ|しぼ[むん]|萎[むん]|つぶれ[てち]|ぺしゃんこ|電池が切/]
]

export function endsInReaction(text){
 // An event planner is stronger on implicit reversals. Defer to the user
 // when they explicitly describe how the performer feels at the end.
 const tail=text.split(/(?:[。、,!?]+|から|たら|けど|のに|と思ったら)/).filter(Boolean).at(-1)?.slice(-16)??''
 return reactions.some(([,pattern])=>pattern.test(tail))
}
export function lastCue(clause){
 // Avoid interpreting explicitly negated emotions as their positive form.
 const s=clause.replace(/(?:悲し|悔し|恥ずかし)くな[いか]|(?:感謝|緊張|大喜び|驚き|照れ)(?:し|て|は)?な(?:い|く)/g,'')
 let last=-1,chosen
 for(const [key,re] of reactions){
  const pos=s.search(re)
  if(pos>last){last=pos;chosen=key}
 }
 return chosen??imagery.find(([,re])=>re.test(s))?.[0]
}

export function focusBeats(text,transition,read){
 // Quoted punctuation belongs to the speaker. Keep "?" as a visual symbol.
 const narrative=text.replace(/[「『][^」』]*[」』]/g,s=>s.replace(/[、,。!]/g,''))
 // Let the existing audience rules interpret a crowd's reaction from
 // the performer's point of view instead of making the performer sleep.
 if(/(?:観客|全員|客席|みんな|周囲|相手).{0,7}(?:寝|無視|無反応|帰っ|黙っ|静ま)/.test(text))return
 const split=new RegExp(transition.source+'|ところから|[。!]+')
 const chunks=narrative.split(split).map(x=>x.trim()).filter(Boolean)
 const explicit=chunks.map(lastCue)
 // A lack of energy to perform an action describes exhaustion.
 if(!explicit.some(Boolean)&&/(?:元気|気力|余力)(?:も|が)ない/.test(text))return ['tired']
 if(!explicit.some(Boolean))return
 const parts=explicit.filter(Boolean).filter((key,i,a)=>i===0||a[i-1]!==key)
 if(parts.length>=2)return parts.length<=3?parts:[parts[0],parts.at(-1)]
 if(chunks.length>=2&&transition.test(text)){
  // Ask the classifier to recover the implicit side of a contrast.
  const first=explicit[0]??read(chunks[0],true)
  const last=explicit.at(-1)??read(chunks.at(-1),true)
  if(first&&last&&first!==last)return [first,last]
  if(!last&&first)return [first,'confused']
 }
 return parts
}
