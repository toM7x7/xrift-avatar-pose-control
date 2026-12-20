import {blocksMotion} from '../planner/text-guard.mjs'
import {musicWords,musicCues,musicFeatures} from './music-features.mjs'
import {musicStep} from './music-controls.mjs'
import {cueRanker} from './packed-scorer.mjs'
import model from './music-model.json' with {type:'json'}

export const rankMusic=cueRanker(model,musicFeatures)
// Limit inference to a possible performance. In particular neither
// 弾 (bullet) nor 三拍子 (a dance or a figure of speech) suffices.
export const musical=s=>/バイオリ|フィドル|fiddle|violin|弓|[絃弦]|指板|ピチカート|トレモロ|運弓|マエストロ|コンダクター?|(?<!コン|ア)タクト|指揮|しきしゃ|conduct|合唱|合奏|管楽器|コーラス|ブラバン|ブラスバンド|交響|オーケストラ|(?<!カラ)オケ(?!ー)|楽団|楽隊|吹奏楽|アンサンブル|楽器|奏者|演奏|合奏団|団員|全パート|全楽器|歌い出し|拍を[刻取]|予備拍/.test(s)
const military=/指揮[官権]|戦[車艦]|[部艦軍小中大]隊|作戦|軍[人曹]|魔法|呪文|魔導|おまじない|武器|妖精|変身|敵|飛び道具|指揮を執|進軍|矢[をがに]|弓[矢道]|射[抜的る]|撃[ちっつ]|的[をに]|弓を引き絞|弓使い|銃|コンタクト|アタクト|カラオケ/
export const talking=/調べ|教えて|やり方|解説|説明|意味|について|依頼[状文]|定義|由来|知りたい|教則|[きしりい]方を聞|譜面[がを]ほしい|撮[影っる]|(?:^|の)絵(?:を|に|が)|イラスト|ポスター|漫画|[描書]いて(?:くれ|ほしい|ください)|写真|動画|解説|料金|宣伝|教則本|値段|壁紙|広告|授業料|調整方法|弾き方|英文|英語|何ですか|どんな楽器|とは[?。!]*$/
export const refusing=/(?:弾き|振り|演奏し|指揮し|奏で)たくな[いく]|(?:指揮|演奏|バイオリン|運弓)(?:者の[役真似]|のまね|の真似)?(?:だけ|を|は|も)?(?:しない|しなく|するな|せず|なし|無し|禁止|抜き|いや|不要|やめ|できない|弾かず|弾かない)|弾(?:くな|かない|かず|けない)|奏で(?:ず|ない)|(?:振ら|触れ|遊ば)(?:ない|ず)|[辞断][退るっり]|しようとし.{0,6}やめ|予定[がは]?な|やっぱりやめ|(?:指揮|演奏).{0,12}(?:やめる|断念|取らず|とらず)|(?:弾こう|ひこう).{0,8}やめ/
export const spectator=/見守|見学|聴(?:く|い|き)|聞(?:く|い|き)|応援|見物|見とれ|見惚|観[てる賞]|(?:人|友達|彼女?|連れ|相棒|相手|先生|相方|親友|友人|奏者|指揮者|選手|楽団員)[がは].*?(?:弾い|演奏|指揮|奏で|鳴ら|踊)|のを見|見てた|(?:相手|人|友[人達]|彼女?|あの子|奏者|先生|指揮者|マエストロ|バイオリニスト)(?:[にへとが]|のため)(?:[はも、,])?.{0,9}(?:[礼手]|会釈|[聞聴見]|挨拶|握手|撮影|歌[っうい]|踊[るっり]|ダンス|ワルツ|円舞曲|親指)|(?:タクト|指揮[棒者]?)(?:に合わせ|を見て|から目)|(?:私|俺|僕|自分)[がは].{0,6}歌[っうい]|お客|[客観]衆|持って行|差し入れ|待って|待機|握手|演奏者に|通るのを|通り過ぎ|してる友|[他友]人を指|先輩に|向けて敬礼|観客(?:の|役|[がは])|奏者(?:に|は|へ)|指揮者(?:に|へ)|[客観]席[でに]|耳を(?!疑)|来てくれ|くれた|に向かっ|にもらっ/
const property=/衣装|修理|片付|持ち運|運[ぶびん]|置いてある|飾[るっ]|[出入]れ物|楽器店|ケース|しまう|しま[いっ]込|値段|売[るっ]|買[いっう]|紛失|掃除|撮影|録音|配信|読[むん]|所有|欲しい|ほしいから|買いたい|貸し|貸す|返してほしい|張り替|受け取|奪[いうっ]|楽器屋|選[ぶびん]|預ける/
export function musicAction(text){
 const s=musicWords(text)
 if(!s||s.length>80||!musical(s)||blocksMotion(s)||talking.test(s)||refusing.test(s))return
 const f=musicCues(s.replace(/せわしない|忙しない/g,'忙しい').replace(/(?:音を)?途切れさせず|音を切らさず/g,'音を伸ばす'))
 if(f.desist&&!f.command&&!f.pizz&&!f.finger&&!/切れず|切らず|歌わず|演奏はせず|[弾ひ]かずに指揮/.test(s))return
 if(/(?:先生|師匠|先輩|ピアニスト|奏者|監督|同僚|指揮者|お師匠さん)[にへ].{0,7}(?:差し出|さしだ|渡[すし]|贈|プレゼント|花束|お花)/.test(s))return
 if(f.rival||spectator.test(s)&&!/指揮者に(?:な[りっる]|変身)|指揮者の.{0,9}合わせて.*弾|客席[にへ].{0,6}(?:向け|向か|響か)/.test(s))return
 if(property.test(s)&&!f.fracture&&!/(?:みたい|のよう|つもり|そんな|たとえ|イメージ)/.test(s)||military.test(s)&&!f.violin&&!f.crew)return
 if(/拍手|おじぎ|お辞儀|会釈|一礼|土下座|手を振|手をふ|ジャンプ|踊[らっる]|踊り(?:た|な|出|ま|続)|ダンスを踊|握手|ガッツポーズ/.test(s))return
 const string=f.violin||f.bow||f.pizz||/(?<!管)[弦絃](?!楽団)|指板|トレモロ/.test(s)
 const guide=f.gesture&&/出番|タイミング|号令|合図|指示|率い|テンポを伝|リズムを示/.test(s)&&!f.violin
 const leading=f.leader||guide||f.crew&&(f.mark||f.gesture||f.groupLead)||/予備拍|指揮/.test(s)
 const act=string||leading||f.playing&&(f.hold||f.tremolo||f.finger||f.fracture)
 if(!act&&!f.crew)return
 const scores=rankMusic(s)
 const other=scores.find(r=>r.key==='ground')
 const first=scores.find(r=>r.key!=='ground')
 const definite=guide||f.bow&&(f.playing||f.sweep&&f.sound)||f.violin||f.leader||f.damage&&string||f.crew&&(f.groupLead||f.gesture||f.mark)||/ピチカート|トレモロ|運弓/.test(s)||f.bow&&f.string||leading&&f.gesture
 if((f.witness||f.topic||f.answer)&&!f.command&&!/(?:指揮者にな|を指揮|を[聞聴]かせ|を奏で)/.test(s)&&!f.damage&&other.score>first.score+.03&&
   !/音を[聞聴]かせ|友達のため|相手のため|観客の前|指揮[者棒]?(?:の.{0,6})?に合わせて/.test(s))return
 if(!definite&&(first.score<.19||other.score-first.score*model.margin>model.threshold))return
 if(!act&&first.key!=='cue')return
 let key=first.key
 // Resolve explicit assignments before inferring technique from imagery.
 if(leading&&(guide||!string||/(?:を|で|に)指揮|指揮(?:者)?として|指揮(?:を|して|する)$/.test(s)))key='cue'
 else if(string){
  key=scores.find(r=>r.key!=='ground'&&r.key!=='cue').key
  if(/弦[をがは]?切(?:らず|れず|れな)|失敗しない|最後まで無事/.test(s))key='smooth'
  else if(f.violin&&/(?:糸|弦|一本|1本|最後|音).{0,12}(?:ぷっ?[ちつ]ん|プッ?[チツ]ン|ぱちん|パチン|ビヨン)/.test(s)||f.damage&&!f.crisp||/バラバラに|ほどけ|[弓弦].{0,5}(?:切れた|[無な]くな|弾けて|逃げ|発火|粉々|吹き飛)/.test(s)||/断弦|弦[をがはもに]?(?:突然)?(?:切れ|ちぎ|飛[んぶ]|破断)|オチ.{0,4}(?:失敗|事故)/.test(s))key='snap'
  else if(/ピチカート|つま[弾び]|摘[みんむ]|[一1]本指|爪弾|指(?:先)?で|弓なし/.test(s))key='pluck'
  else if(/トレモロ|スタッカート|震音|小刻|(?:せわしな|忙しな|慌ただし|矢継ぎ早).{0,14}(?:短|細か|はね)|バタバタ|[早速]く往復|高速|フラッシュ|刻[みむん]|[早速]弾/.test(s))key='quick'
  else if(key==='snap'&&!f.trouble&&!f.damage&&(f.crisp||!f.fracture&&!/失[くっ]|故障|無くな|消え|事故|急に|オチ|ドジ|失敗|台無し/.test(s)))key=f.speed||f.tremolo?'quick':'smooth'
 }else if(!f.crew)return
 return musicStep(s,key)
}
