import {endingFeatures} from './ending-features.mjs'
// Choose at most one boundary between the action and an event. All
// character gaps compete with the "no event" option. No network, analyzer
// or third-party dictionary. The trainer and browser share this extractor.
const hiragana=/[ぁ-ん]/
const katakana=/[ァ-ヿー]/
const kanji=/[一-龯々]/
function kind(char){
 return hiragana.test(char)?'h':katakana.test(char)?'k':kanji.test(char)?'c':/[0-9]/.test(char)?'n':'-'
}
const pose=/(?:ジャンプ|跳躍|回転|飛び蹴り|跳び蹴り|キック|スピン|二段跳び|宙返[りっ]|宙|ホバリング|跳ね|浮遊|飛翔|滞空|[空宙]に浮|浮[いかきく]|バウンド|上昇|跳[んびぶ]|飛[んびぶ]|空中|羽ばた|翼|重力|ガード|バリ[アヤ])/
const gesture=/(?:両手|片手|手[をで]|[左右]手|片足|腕|ひざ|膝|防[御いぐ]|シールド|魔法|[撃打]っ|放[つっ]|波動|[振ふ][っりる]|挨拶|ビーム|フリフリ|ばいばい|バイバイ|バタバタ|手足|目線|耳|胸|開脚)/
const direct=/(?:回転|周|ジャンプ|飛び|キック|蹴[りっる]|飛ぶ|ホバリング|羽ばた|宙返|ガード|波動|逆さ|上昇|跳ね|右へ|左へ|回[っりる]|お辞儀|万歳|土下座|[手腕]を[振ふ]|両手|片手|拍手[すし]|踊[りるっ]|ダンス|ポーズ|ゆっくり|バウン[ドス]|速く|大きく|低く|そっと|着地[すし]|最後に|もう一度|のみで)/
const event=/(?:拍手|視線|[目口頭肩顔膝腰]が|[息足]が|緊張|魔力|燃料|ガス|残量|スタミナ|充電|動力|電池|切れ|払底|尽き|失[敗速]|怖|ぞっと|びっくり|ビク|歓[喜声]|喝采|アンコール|[笑喜恥照]|注目|あがっ|優勝|成功|勝っ|クリア|一位|得点|転[倒ん]|おでこ|[打滑]っ|回っ|酔|尻もち|[褒誉]|無反応|静[寂ま]|見られ|帰っ|ゼロ|空席|[誰だ]れ?も|よそ見|いない|黙|ガラガラ|異変|グル|くらくら|ぐる|しーん|ぶつ|衝突|ゴ[チツン]|急に|やば|まさか|とうとう|すっかり)/
const people=/(?:一同|一座|みんな|会場|スタンド|視聴|人気|反応|お?客|観[客衆]|周[囲り]|家族|仲間|友人|友[達だ]|先輩|好きな|親友|推し|相手|誰も|誰一人|全[員部]|みなさん|ファン|子供|子ども|彼女?|先生|人々|審査員|自分|自画自賛|私[がは]|俺[がは])/
const landing=/(?:降り|下り|着地|着[氷陸]|踏み外|足元|頭上|天井|梁|額|床|足[脚場]|脳天|地面|視界|目の前|三半規管|平衡感覚|電源|電力|バッテリ|装置|エネルギー|自信|[HhMm][Pp])/
const request=/(?:してください|下さい|したい|お願い|してほしい|だけ[。!?]?$|だけでいい|おねがい|ませ[んぬ]|禁止|しない|ないで|控えめに|感じで|イメージで|イメージ$|教えて)/
const temporal=/(?:瞬間|途中|最中|とたん|途端|直後|後|最後|拍子|直前|矢先|さなか|反動|ところ|時点|とき|瞬間|タイミング|際|最上部|あと|頂点|中|せい|ため|間|はず|結果|事|おかげ|おわり|終わり|あまり|勢い|まま|つもり|果て|そこ|直前|先|同時|時|場所|うち)(?:だった|になった)?(?:にも|なのに|には|とは|で[もは]|[でがはにか])?$/
const conjunction=/(?:したら|[いて]たら|やいなや|や否や|あるいは|瞬く間に|のだが|わけだが|[ていっ]たが|ましたが|たところ|[るくれ]と|たのに|ないで|じゃなく|それが|ところが|なのに|ものの|んだけど|けれども?|とたんに|途中で|[んっい]だら|ために|だった|んだが|として|[っい]て|したら|し終えた|てみれば|なら|れば|したとたん|んだ瞬間|ばかりに|していると|してみると|したところ|た途端|ついでに|したあとに|[ただる]せいで|[するとた]が|と思いきや)$/
const tag=/(?:すると|そのとき|その時|そこで|途端に|その場で|その先に|そのあと|その後|でも|実は|ところが|けれど|なのに|やがて|そうしたら|ふと|はっと|なんと|まさかの|あろうことか|しかし|すると突然|[だに]が|その結果|するとなんと|結末[はが]|オチ[はが]|急に|いつのまにか|最後[には]|突然|そのまま|気がつけば)$/
const annex=/^(?:直後|最中|瞬間|とたん|途端|ところ|終わ|始め|決め|み[るた]|なお|いたら|っ[てた]|ると|ながら|の[直後あせと]|ため|はず|その|よう|もの|こと|つもり|矢先|拍子|反動|[てに]から|のに|せい|だけ|と同時|きった|そのまま|たり|がら|すぎ|完成|いながら|くな|たと|じた|最終|演技|つつ|みたい|同時|[、。])[ぁ-ん一-龯々、。]?/
const contextual=/(?:[頭額肩腰尻顔目]を|[空宙]中|雲|地上|地面|見[えた]|選手|人が|そのまま|られ|でき|終え|落ち|ぶつ|[目頭肩顔肘尻腰]が|なく|ぞっ|興奮|無|静[寂止]|だ[れが]|クラクラ|めまい|汗|衝撃|底|切れ|倒れ|滑|痛|コケ|すべ|カラ|燃え|まわ|揺|赤|投げ|たんこぶ|バテ|吐[きい]|気分|ダメ|到達|笑|うまく|最高|恥|注目|涼|歓|印象|素[顔直]|目撃|怖|トラブル|ひや|ひぇ|不安|大[人騒爆盛活変]|意識|一等|感動|失|故障|疲|息|動け|我に|気[ま付づ]|知ら|ぬけ|抜け|初[め挑]|世界|恐|こわ|バレ)/

const features=[pose,gesture,people,landing,direct,event,request,contextual]
function linkFeatures(a,b){
 const x=kind(a.at(-1)),y=kind(b[0])
 const out=['@','k'+x+y,'<'+a.at(-1),'<'+a.slice(-2),'<'+a.slice(-3),'>'+b[0],'>'+b.slice(0,2),'>'+b.slice(0,3),
  'k'+a.at(-1)+y,'k'+x+b[0],'p'+a.at(-1)+b[0]]
 const tail=a.replace(/[、。,!?]+$/,'')
 const q=features.map(rx=>rx.test(b))
 const boundary=temporal.test(tail)||conjunction.test(tail)||tag.test(tail)
 const punct=tail!==a
 const ended=boundary||punct
 const later=/(?:たら|のに|せいで|[っい]てから|直後|結果|[ただる]が|のあと|決めた|したとき|ると|た瞬間|それから|ものの|ところが|け[れど]|(?:と思|とおも)ったら|ていると|[！。!、])/.test(b)
 const particle=/^(?:[ぇぉぁぃゎゅゃょっーんン、。]|[もにとでがをへは](?!ま|う|く|ん|っ))/.test(b)
 const noun=/^[一-龯々]{1,4}(?:[にはがへでもとを]|から|たち|さん|しか|する|一人)/.test(b)
 const middle=annex.test(b)||/^(?:する|した|て|回転|って|ながら|だけ|ように|して|見せ|飛び|跳び|出して|披露|続けて)/.test(b)
 const verb=/[いうったれもらでしじてりるとがばだんき]$/.test(a)
 const hit=endingFeatures(b)
 hit.forEach((v,j)=>{if(v)out.push('s'+j)})
 const n=hit.filter(Boolean).length
 const status=[boundary,ended,verb,verb||ended,!later&&!middle,ended&&!middle&&!later,ended&&!particle]
 const clue=[...q,n>=1,n>=2,n>3,n>6,particle,noun,later,middle,pose.test(a),people.test(b.slice(0,6)),event.test(b.slice(0,6))]
 const bits=[...features.map(rx=>rx.test(a)),...clue,...status,punct,temporal.test(tail),conjunction.test(tail),tag.test(tail),
  a.length<5,b.length<4,b.length>19,a.length>16,x==='h'&&y==='c',x==='c'&&y==='c',x==='k'&&y==='k',
  ...status.flatMap(value=>clue.map(indicator=>value&&indicator))]
 for(let j=0;j<bits.length;j++)if(bits[j])out.push('#'+j)
 return out
}
export function linkGaps(text){
 const result=[]
 for(let i=2;i<text.length-1;i++){
  if(/[\uDC00-\uDFFF]/.test(text[i]))continue
  result.push([i,linkFeatures(text.slice(0,i),text.slice(i))])
 }
 return result
}
