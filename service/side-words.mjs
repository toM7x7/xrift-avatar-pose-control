// Normalize phonetic instructions where a side is actually plausible.
// Keep the user's original spelling in the editor and the undo history.
export function bodySides(s){
 return s.replace(/(?:ひだり|ヒダリ|みぎ|ミギ)(?=(?:の|側の?|回りに?|まわりに?|に)?(?:手|腕|肩|足|脚|ひざ|膝|爪先|て(?:で|は|を|だけ|$)|あし|うで|[一二12]|[回ま]|ターン|向|振|傾|ひね|ねじ|進|スピン|キック|ジャンプ|にして|へ|で|$))/g,
  label=>/ひだり|ヒダリ/.test(label)?'左':'右')
  .replace(/([左右両])(?:の)?(て|あし|うで)(?=に|を|で|は|だけ|$)/g,(_,side,part)=>side+({て:'手',あし:'足',うで:'腕'})[part])
}

const direction={右:'right',左:'left',両:'both',片:'right'}
const hand=/([左右片両])(?:方の?|の)?(?:手|腕)/
const salute=/^(?:お?手(?:を|で)?[振ふ](?:って|る|り|りたい)|[振ふ](?:って|る|りたい)|(?:ご)?(?:挨拶|あいさつ|アイサツ)|こんにちは|こんにちわ|おはよ(?:う|ー)?|こんばんは|やっほ[ー〜~]?|ヤッホ[ー〜~]?|またね|じゃ[あー]ね|さよ[うー]?なら|ハロー|バイバイ|ばいばい|おーい|おやすみ|お疲れ(?:さま|様)?)$/
// The basic one-hand editor only has left/right. Bilateral waves and
// changes in amplitude need the routine editor, also on the ground.
export function sidedGreeting(raw){
 const s=raw.replace(/[\s、。,「」!〜~]/g,'')
 const m=hand.exec(s)
 if(!m)return
 const rest=s.replace(/^(?:仲間|[お]?客(?:様|さん)?|観客|みんな|みなさん|皆さん|皆|友[達人]|先輩|友だち|友達|親友|友人|カメラ|客席|相手|知り合い)(?:に|へ)(?:向かって)?/,'')
  .replace(hand,'').replace(/^(?:を|で|は)/,'').replace(/(?:で|は|に|して|したい|する|しよう|します|してください|をお願い(?:します)?)$/,'')
  .replace(/元気に|小さく|軽く|おおきく|控えめに|大きく|ゆっくりと?|ゆったり|すばやく|素早く|速く|全力で/g,'')
  .replace(/^(?:を|で|は)/,'')
 if(!salute.test(rest)&&!salute.test(rest.replace(/(?:と|って|といって|と言って)$/,'')))return
 const side=direction[m[1]]
 const size=/小さく|軽く|控えめ/.test(s)?'soft':/元気に|おおきく|大きく|全力で/.test(s)?'strong':null
 const pace=/ゆっくり|ゆったり/.test(s)?'slow':/素早く|すばやく|速く/.test(s)?'fast':null
 if(side==='both'||size){
  const intent={motion:'routine',plan:'wave',hand1:side}
  if(size)intent.size1=size
  if(pace)intent.rate1=pace
  return intent
 }
 if(!/(?:挨拶|あいさつ|アイサツ|やっほ|ヤッホ|おはよ|こんにち|おーい|ハロー|お疲れ|こんばんは|おやすみ|またね|じゃ[あー]ね|さよ[うー]?なら)/.test(s))return
 const intent={motion:'wave',side}
 if(pace)intent.pace=pace
 return intent
}
