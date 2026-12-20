// A reaction attached to an explicit movement must not replace that
// movement. A matched short reaction remains short. Offer the longer
// reading next to it only when it expresses the same ending.
export function withLongerReading(previous,proposal){
 const [take]=proposal.takes??[]
 const plan=proposal.intent?.plan
 const role=proposal.intent?.role1??'thrill'
 const waveBack=previous.intent.plan==='wave-cheer.proud'&&plan==='wave-pulse'&&!proposal.intent.role2
 if(!waveBack&&(plan!=='pulse'||(previous.intent.motion==='R31'&&role!=='thrill')||(previous.intent.motion==='R34'&&role!=='wilt')))return previous
 if(!take||previous.takes?.length>=3)return previous
 const short=previous.intent.motion!=='routine'
 const label=short?'短い反応':'今の流れで'
 const old=previous.takes?.length?previous.takes:[{intent:previous.intent,label,note:previous.note??previous.mood??label}]
 return {...previous,takes:[...old,take],selected:previous.selected??0}
}
const airCue=/[宙空]中|宙に|空に|空の上|跳[びぶんね躍]|飛び[上あ]|飛ん|ジャンプ|上昇|滞空|重力|時[間をが]|着地|[飛浮][ぶい]|頂点|頂上|離陸/
const restriction=/片[足脚]で|[左右]足だけで|腰[をは]?落と|屈伸|突き出[しす]|スクワット|(?:[二三四五2345]回|[二三四五2345]連)(?:連続)?(?:で)?(?:ジャンプ|跳[ぶんべび])|(?:ジャンプ|跳躍)(?:を)?[二三四五2345]回/
const directedAt=/(?:同僚|彼女?|親友|[友知]人|[味相]方|相手|仲間|友達|相棒|チームメイト|あの[子人]|お客さん)[がは].{1,30}(?:私|こちら|こっち|俺|成功|してくれ|僕)|(?:のを|様子を)(?:見て|眺めて)/
const specific=/差し出|入場|登場|スピーチ|来場|会場を間違|大きな音|悲鳴|恐る恐る|おそるおそる|ドッキリ|自己ベスト|見上げ|同じバス|いたずら|[飛と]びつ|やせ我慢|堂々|奮起|挑戦|感謝(?!祭)|ムカつく|偉そう|失礼|煽[りるっ]|自信満|見間違い|頭が真っ白|あきらめず|気合[がを]|やる気[がを]湧|拍手を送|タッチ/

// Preserve existing choreography when it already captures a more
// specific setup or outcome than a generic rise or fall. "The clock
// stopped" is different from "my hand stopped while waving."
export function keepDetail(s,proposal,previous){
 const old=previous?.intent
 const ids=old?.plan?.split('-')??[]
 const next=proposal.intent?.plan
 if(restriction.test(s))return true
 if(old?.plan&&directedAt.test(s)&&!/(?:私|僕|俺|自分|こっち)[はもが].{0,14}(?:[跳飛]ぶ|ジャンプ)/.test(s))return true
 if(airCue.test(s))return false
 if(old?.plan==='levitate'&&/雲|[空宙]を|空から/.test(s))return true
 if(old?.motion==='R51'||old?.motion==='R56')return true
 if(old?.motion==='R31'||old?.motion==='R34')return 'option'
 if(old?.motion==='compose'&&/テンション(?:が|は)?(?:爆)?上が|やった$/.test(s))return true
 if(old?.plan==='wave-cheer.proud'&&next==='wave-pulse'&&!proposal.intent.role2&&/見てくれ|気づ[いく]|振り返[しす]|返[し事]|応え/.test(s))return 'option'
 if(old?.motion!=='routine'||next!=='pulse')return false
 if(ids.length>1&&specific.test(s))return true
 const role=proposal.intent.role1??'thrill'
 if(role==='swing'||role==='dip')return false
 if(ids.includes('collapse')&&/立っていられ|疲れ[た果て]|くたくた|へとへと|ヘトヘト/.test(s))return true
 if(ids.includes('sad')&&/気力[がも]?な[いく]/.test(s))return true
 if(ids.includes('stomp')&&/悔し/.test(s)&&/うれし|嬉し|喜び/.test(s))return true
 if(Object.keys(proposal.intent).some(k=>/^(?:signal|size|spin|hold|hand|rate)/.test(k)))return false
 const start=ids[0],end=ids.at(-1)
 if(old.plan==='cheer-sad'&&role==='hasty'&&/はしゃ|喜[ぶんび]/.test(s)&&/しょんぼり|落ち込/.test(s))return 'option'
 if(end.includes('scratch')&&/間違|外し|別人|名[前札]|恥|衣装|[裏表]返|チョコ|滑[っり]/.test(s))return true
 if(!previous.mood)return false
 if(ids.length===3&&ids[1]==='shock'&&['open.dip','open.proud'].includes(start))return true
 if(start==='shock'&&end.includes('cheer')&&role==='thrill'&&/サプライズ|こっち|祝[っい]|突然|不意/.test(s))return true
 if(start==='tilt'&&end.includes('cheer')&&/一安心|ほっと|ホッ/.test(s))return true
 if(start==='collapse'&&/観客|救[世い]|援[軍助]|味方|サプライズ|絶望/.test(s))return true
 if(start==='sad'&&end.includes('cheer')&&/判定|結果|合格|合否|通知|景品|賞を|プレゼント|くじ|[当落]選/.test(s))return role==='rescue'?'option':true
 if(start==='cheer.proud'&&ids[1]==='shock'&&end==='sad'){
  if(role==='wilt')return true
  if(/合格|合否|判定|夢|投票|失格|審判|くじ|[当落]選|表彰台/.test(s))return role==='hasty'?'option':true
 }
 return false
}
