// Evidence of a three-beat dance, the participant and their first step.
// Keep asking someone to dance and watching a dance distinct from dancing.
export function danceWords(s){
 return s.normalize('NFKC').toLowerCase().replace(/\s/g,'').replace(/ふたり|2人/g,'二人')
  .replace(/お?あいて/g,'相手').replace(/わるつ/g,'ワルツ').replace(/だんす/g,'ダンス')
  .replace(/ひだり/g,'左').replace(/みぎ/g,'右').replace(/うしろ/g,'後ろ').replace(/おど/g,'踊')
}
// Resolve an explicitly assigned role before judging style. "Your side
// steps back" and "step back toward you" have opposite implications.
const me='(?:自分|僕|ぼく|私|わたし|こちら|こっち|俺|おれ|自分の方|こちら側)'
const partner='(?:相手(?:側)?|相棒|相方|パートナー|あなた|あんた|君|そっち|そちら|そちら側|向こう|あちら|彼女?|あの人|あの子|もう一人|その人|友人|友達|友だち|先輩|恋人|お?連れ|先生|好きな人|お姫[様さ]|姫|王子)'
const forward='(?:リード(?!され|を任せ|をお願い|してくれ|してもら|を預|を信じ)|リーダー|先導|引っ?張|前進|左足|左から|前に出|前に踏|前へ|先に出|主導)'
const back='(?:後退|下が|右足|右から|フォロ|受け(?:側|手|役)|後ろ(?:に踏|から|へ|に引)|[引ひ]く側)'
// Limit the scope of each assignment to its clause. "You lead, I
// follow" contains both cues. Do not count the second as yours as well.
const named=(who,role)=>new RegExp(who+'(?:が|は|に[はも]?|から|の(?![手腕指]))[^。、,がは]{0,5}?'+role+
 '|'+role+'(?:担当|役|側|パート|ー)?(?:は|を|が|の|で)(?:この)?'+who)
const mineFirst=named(me,forward),mineBack=named(me,back)
const theirsFirst=named(partner,forward),theirsBack=named(partner,back)
const askingOther=new RegExp(partner+'を(?:優しく|そっと|軽く)?(?:リード|先導|導[いく]|引っ張)')
const beingLed=new RegExp(partner+'(?:に|の).{0,4}(?:リード|先導|導き|指先|合図).{0,5}(?:任せ|委ね|ついて|合わせ|従|頼|信|引か)')
export function namedRoles(s){
 const ownLead=mineFirst.test(s)||askingOther.test(s)
 const ownBack=mineBack.test(s)||beingLed.test(s)
 const otherLead=theirsFirst.test(s),otherBack=theirsBack.test(s)
 const passive=/(?:リード|先導|主導権?|リーダー役).{0,9}(?:預け|ゆだね|委ね|任せ|お願いし[たて]|してもら[うっ]|してほし)|(?:手|指|腕)を.{0,4}(?:引かれ|ひかれ|[取と]られ|[取と]ってもら)|(?:リード|エスコート|先導)され|導かれ/.test(s)
 const active=/(?:引っ?張|リード|先導|主導)(?:ろう|しよう|し[たて]|したい|役にな)|(?:相手|君|彼女)を.{0,4}(?:連れ|リード|導[いく])/.test(s)
 return {ownLead,ownBack,otherLead,otherBack,passive,active}
}
export function danceCues(text){
 const s=danceWords(text)
 return {
  duet:/二人|二つ|2つ|ふた[りつ]|2体|二体|[二2]人組|二匹|2匹|[二2]人で|手を[取と]り合|手と手|息を合わせ/.test(s),
  room:/夜会|舞踏会|開幕|ダンスパーティー|舞踊会|宮中|王城|舞踏場|宮廷舞踏|社交界/.test(s),
  stageOnly:/家[具電]|音[響質量]|照明|修理|開け|装飾|番組|演奏|歌唱|曲名|音楽|仕事|撮影|練習場|会場|教室|先生|背景|床掃除|小説|衣装/.test(s),
  otherJob:/足を踏まれ|踏んでしま|痛[むがい]|踏み鳴ら|わび|断|落ち込|困[っる]|[転倒]ん|ミス|失敗|頑張|励ま|ほめ|褒め|たたえ|祝っ|[見み]とれ/.test(s),
  explaining:/説明|意味|解説|教え|知りたい|初心者向けの資料|図|手順|するには|必要|方法|とは|デザイン|曲を|文字|鑑賞|応援|拍手/.test(s),
  requestDance:/(?:踊って|ワルツ|舞って|ステップ|円舞曲|ペアダンス|ダンス)(?:を|して)?(?:お願い|くれ|下さい|ください|がいい|つくっ|作っ|頼|ほし|やろう)/.test(s),
  floorPattern:/[箱隅]|四つ角|輪郭|描く|図形|足で|足跡/.test(s),
  named:/ワルツ|waltz|円舞|えんぶきょく|社交(?:場の)?ダンス|ソシアルダンス|ボールルーム|ボックス(?:ステップ|ダンス)|ペアダンス/.test(s),
  box:/ボックス|四角|長方形|前横|後ろ横|足をそろえ|すり足/.test(s),
  beat:/[三3](?:つの?)?拍|三(?:つ|つずつ)数え|ワンツー(?:スリー|スリ)|1[・,、]?2[・,、]?3|一二三|いちにっ?さん/.test(s),
  stage:/舞踏|舞踊|ダンス(?:ホール|フロア|パーティ)|宮廷|宮殿|お城|王宮|シャンデリア/.test(s),
  fairy:/紳士|淑女|ガラスの靴|舞踏|貴族|おとぎ|ドレス|王[子女]|姫|プリンセス|燕尾服|伯爵|仮面/.test(s),
  bride:/花[嫁婿]|結婚|披露宴|夫婦|初めてのダンス|ファーストダンス|新郎|新婦/.test(s),
  action:/踊|ダンス|ステップ|舞[いうっおえ]|舞える|円舞|ワルツ|足運び|一曲|ペアダンス|歩み|いちにさん|三拍子|宮廷舞踏/.test(s),
  solo:/ソロ|ひとり|一人|シャドー|見えない|相手なし|想像/.test(s),
  soft:/優雅|華麗|[軽かる]やか|エレガント|ゆったり|ゆっくり|ふんわり|ふわ|たおやか|漂|滑|なめらか|浮|ロマンチック/.test(s),
  partner:/二人|ペア|恋人|伴侶|カップル|パートナー|相[手棒方]|相手役|組んで|対面|向[きか]い合|向かいあ/.test(s),
  together:/一緒|いっしょ|と一曲|と踊|とダンス|とステップ|息[をが]|組で|互いに|ふれあ|抱[きく]|寄り添|ホールド/.test(s),
  frame:/[手腕].{0,6}(?:添|当て|組|合わ|つな|繋|[と取]っ|取ら|[引ひ]|回す|重ね)|肩|腰に手|肘を|フレーム/.test(s),
  girl:/女(?:性パート|[性役]|子役)|フォロー役/.test(s),
  forward:/前[進へ]|前に|左(?:足|から|を前)|先に(?:出|動)|踏み出す|リーダー側|男(?:性パート|役)/.test(s),
  back:/後退|後[ろ方]|下が|引[くい]|先に引|遠ざか|バック|右足|右から/.test(s),
  guiding:/リード|リーダー|導[くいき]|先導|主導|率い|引っ?張|エスコート/.test(s),
  passive:/引かれ|導かれ|任せ|身を[委ゆ預]|もら|貰|連れられ|てくれ|従[ういっ]|取られ|していただ|され[るて]|[応答]じ|誘われ|受け[手側役身]|ついて[行い]|フォロ/.test(s),
  paired:/相[手棒方]|あの[人子]|彼|向こう|君|あなた|パートナー|あちら|お姫|王子/.test(s),
  partnerLead:/(?:相[手棒方]|向こう|君|あちら|彼女?|あなた|パートナー|あの[人子])が.{0,6}(?:先|リード|リーダー|前|左足|導)|(?:相[手棒方]|彼女?|君|あなた|お相手)のリード|(?:リード|先導).{0,4}(?:相手|彼女|向こう)/.test(s),
  partnerBack:/(?:相[手棒方]|向こう|彼女?|君|あなた|パートナー|あちら)(?:は|が).{0,6}(?:後退|下が|引[くい]|右足|フォロ)/.test(s),
  follower:/フォロ|従[ういっ]|後退役|誘われ|後ずさ|受け[手身役側]|受け[るて]|合わせる/.test(s),
  me:/自分|私|こっち|こち[らゃ]|ぼく|僕|おれ|俺/.test(s),
  give:/[てで]あげ[るて]|相手[をに](?:リード|導|エスコート)|手を[取と]り|エスコート役|引き受け|任さ/.test(s),
  mine:/自分|私|僕|こっち|俺|こちら/.test(s)&&/(?:自分|私|僕|こっち|俺|こちら)[がは].{0,8}(?:先|導|主導|引っ?張|リード|リーダー)|(?:リード|まとめ役).{0,4}(?:私|僕|自分)/.test(s),
  entrusted:/(?:相手|彼女?|向こう|あなた|君|人)の(?:先導|リード)|(?:リード|主導).{0,5}(?:任せ|委ね|おまかせ)/.test(s),
  offer:/お手を|一曲.{0,6}(?:いかが|どう|お願い|ご一緒)|踊[りっ].{0,5}(?:ません|いただ|くれ|くださ)|招待|誘|ダンスの(?:挨拶|前)|差し|さしのべ|申し込|お願い(?:する|の)/.test(s),
  directed:/片[膝ひ]|跪|ひざまず|膝を|お辞儀|返事|差し|手を(?:広|添|出|伸)|低くして/.test(s),
  thanks:/励ま|慰め|一礼|拒否|許す|相手がいな|断|お礼|失礼|謝|お祝い|会釈|求婚|感謝|拍手|祝[福う]|うなず|困|へこ|笑|悩/.test(s),
  start:/後[ろ退]|向こう|先に|最初|左足|右足|前進|一歩|歩き|出だし|踏み|始め|踏む/.test(s),
  respond:/られ|誘われ|誘いに|くれる|応[じえ]|任せ|合わせ|もらっ|受け|その人|引かれ|従[いう]|委ね|つい[てた]|合図/.test(s),
  quote:/と言|って言|とお|みたいな|って感じ|ポーズ|言って|伝え|ことば|声を|感じで|された/.test(s),
  permit:/踊りに|ダンスに|ワルツに|会に|踊ろう|踊らない|(?:ダンス|ワルツ|一曲|一緒に).{0,6}(?:願|お願い|くださ|くれ|ますか|どう|行こう|ですか)/.test(s),
  invite:/誘|招[待く]|いかが|どうぞ|ませ[んぬ]か|勧誘|片[ひ膝]|ひざまず|手を[広差]|跪|求婚|プロポーズ|申[し込]|儀式|忠誠/.test(s),
  declined:/(?:参加|出場|出演|出席|踊り|ダンス|ワルツ|ステップ|一曲)(?:は|を|に|へ|には)?(?:いたしません|しません|しない|しなく|せず|遠慮|辞退|お断り|やめ|なし|パス|する気[がは]?ない|抜き)|踊[らり](?:ないで|ずに|ないと|ねえ|ぬ|ません|たく[は]?ない)|不参加|欠席|[お断拒]断り|断って/.test(s),
  crossing:/通り[抜過]|通過|駆け抜け|割って入|横切|横ぎ|通行|見物|見入|見てい|見届け|うらや|羨ま|踊[るっ].{0,9}(?:眺め|観客|景色|撮[るっ]|収め|邪魔)/.test(s),
  accident:/ずっこけ|ズッコケ|こけ[るた]|転[倒落]|[躓つ]まず|滑[るっ]|足がもつれ|転[がぶん]|よろけ|尻[も餅]|失神|気絶/.test(s),
  courtship:/(?:一曲|踊|ダンス|ステップ|お手|ワルツ|[一ご]緒|相手|お付き合い|お?手を|手のひら).{0,10}(?:いただけ|てくださ|いかが|ませんか|お願いでき|くれますか|どうで|招待|誘い|お誘|申[し込]|ご一緒|をどうぞ|手を[差伸])/.test(s),
  spectator:/見[えてるた守学]|見[と惚]|観客|応援|鑑賞|眺め|観[るて]|見送|拍手|手拍子|たた[くい]|手を振|手をふ|見学/.test(s),
  false:/なし|無理|いらな|やめ|止め|[嫌拒]|拒否|断[らるりっ]|しない|しなく|ない|禁止|[踊]らず|できず|失敗|消え/.test(s),
  stop:/観客|終わ|終え|帰り|後に|済ん|前に|まで|だけ|終演|待[機っつ]|ポーズ|お辞儀|一礼|緊張|辞退|勘弁/.test(s),
  another:/走|ペット|歩[くい]|逃|箱|ごっこ|競争|競技|選手|指揮|ギター|ピアノ|歌|曲名|曲を|英訳|動画|絵|作成|知りたい|どこ|とは|教えて|説明|sns|お願い|フォロワーが/.test(s),
  otherDance:/[激烈]|戦[う闘]|バレエ|[踊舞]りまく|ヒップホップ|ロボット|アイス|タンゴ|かくかく|ブレイク|盆踊|キレ|おふざけ|面白|変な|バトル|三人|みんな|左右|腰を|アップテンポ/.test(s),
  trick:/飛|跳|ジャンプ|走|回転|くる[りく]|降り|浮い|宙|倒れ|崩れ|尻もち|滑っ|両足|立[つっ]|寝[る転]|腕を回|攻撃|防御|屈伸|地団駄/.test(s)
 }
}
export function waltzFeatures(s){
 const f=danceCues(s),roles=namedRoles(danceWords(s))
 const flags=[...Object.values(f),...Object.values(roles)]
 const family=[f.named,f.beat||f.box,f.stage||f.fairy||f.bride,f.partner||f.together||f.frame,f.action]
 return [...flags,...family.flatMap(v=>flags.map(x=>v&&x)),
  roles.ownLead&&!roles.ownBack,roles.ownBack&&!roles.ownLead,roles.otherLead&&!roles.otherBack,roles.otherBack&&!roles.otherLead,
  roles.active&&f.paired,roles.passive&&f.paired,f.otherJob||f.accident||f.declined||f.crossing,f.courtship&&!f.respond,
  roles.passive&&!roles.ownLead,roles.active&&!roles.otherLead,f.room&&f.action,f.duet&&f.action,f.beat&&f.floorPattern,f.offer&&!f.respond,f.directed&&!f.thanks,f.permit&&!f.thanks,f.invite&&f.directed,f.start&&f.frame,f.give&&f.offer,f.respond&&f.frame,f.guiding&&f.passive,f.guiding&&f.give,f.follower&&f.paired,
  f.me&&f.partnerLead,f.back&&!f.partnerBack,f.forward&&!f.partnerLead,f.frame&&f.passive,
  f.invite&&!f.passive,f.false&&!f.solo,f.action&&!f.invite&&!f.spectator].map(Number)
}
