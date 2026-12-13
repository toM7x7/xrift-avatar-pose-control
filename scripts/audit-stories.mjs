import {readRequest} from '../service/request.mjs'
export const probes=[["福引で一等が当たったと思ったら、番号を読み間違えてた","cheer|jump|proud","sad|collapse|scratch"],
["もう落選だと思ったら、追加で合格の通知が来た","sad|collapse","cheer|jump|dance"],
["自慢げに新作を披露したら、値札がついたままだった","proud|open","scratch|turn"],
["お化けにびっくりしたけど、正体はうちの猫でほっとした","shock","nod|dip|open|scratch"],
["ノリノリで踊ってたら、先生に見られてた","dance|wild","scratch|turn|bow"],
["楽しみに待ってたライブがまさかの中止","dip|cheer|open","sad|collapse"],
["失敗して落ち込んでたら、仲間に励まされて元気が出た","sad|collapse","proud|cheer|jump"],
["発表会で緊張してたけど、拍手をもらってお礼した","tilt|dip|scratch|sad","bow"],
["お土産を差し出したら、受け取ってもらえずしょんぼり","reach|open","sad|collapse"],
["得意げに説明してたら、全部逆だったので平謝り","proud|open","bow|dogeza"],
["やっと優勝したのに、目が覚めたら夢だった","cheer|jump|proud","sad|collapse|tilt"],
["待ち合わせで手を振ったら、まさかの人違い","wave","scratch|turn"],
["悔しくて足を踏み鳴らしたあと、気を取り直して胸を張る","stomp","proud"],
["もうダメだと膝から崩れたけど、逆転勝利で飛び上がる","collapse","jump|cheer"],
["自信満々で登場したのにマイクが入ってなかった","proud|open","scratch|shock|turn"],
["無我夢中でダンスしてたら、曲が突然止まってキョトン","dance|wild","tilt|shock"],
["宝箱をワクワクしながら開けたら空っぽだった","dip|open|reach","sad|collapse|shock"],
["お礼に一礼したら褒められて照れ笑い","bow","scratch|turn"],
["もうだめと絶望してたら実はドッキリでびっくり","sad|collapse","shock"],
["ガッツポーズを決めた直後に反則負けになった","cheer|proud","sad|collapse|shock"]]
export const fresh=[["初めてのソロでドキドキしたけど、歌い切って一安心","dip|tilt","nod|open"],
["ホームランで大喜びしたらファウルの判定だった","cheer|jump","sad|collapse|shock"],
["ピザを楽しみにしてたのに、店が閉まっていた","dip|open","sad|collapse"],
["サインを求められて得意げになったら、宅配便の受け取りでした","proud|open","scratch|tilt|shock"],
["ボーナスに期待したら封筒が空っぽ","dip|open","sad|shock"],
["大失敗でしょんぼり、その後もう一度挑戦","sad|collapse","proud|jump"],
["自分だけ拍手されて照れたけど、最後にゆっくり一礼","scratch|turn","bow"],
["景品はハズレだと思ったら特賞に当選","sad|collapse","cheer|jump"],
["カラオケで激しく踊ったら、隣の部屋に見られた","wild","scratch|turn"],
["大声でびっくりしたけど、サプライズと知って嬉しい","shock","cheer|jump"],
["得意げに指揮してたら、オーケストラが帰った","proud|open","tilt|shock|sad"],
["表彰台で胸を張ったら、ズボンが裏返し","proud|open","scratch|turn"],
["テストが不合格だと思ったら、合格だった","sad|collapse","cheer|jump"],
["テストが合格だと思ったら、不合格だった","cheer|jump","sad|collapse"],
["朝から地団駄、その後は寝転がる","stomp","lie"],
["サイコロを振ったら大当たり、そのまま飛び跳ねる","cheer|jump","jump"],
["初デートで緊張、花を差し出す、断られてがっかり","tilt|dip","sad|collapse"],
["ステージで手を振ったのに、客席は無人","wave","sad|scratch|shock"],
["悔しくて地団駄を踏んでたら、リズムに乗って踊り出した","stomp","dance|wild"],
["暗闇におそるおそる入ったら、いきなり悲鳴","tilt|dip","shock"]]
export const novel=[["遠足を心待ちにしてたのに、まさかの雨天延期","dip|open","sad|collapse"],
["新品の靴を見せびらかしたら、左右が逆だった","proud|open","scratch|tilt|shock"],
["満点で大喜び、その後答案の名前が別人だと気づく","cheer|jump","scratch|shock|sad"],
["転校初日でおどおど、みんなに迎えられて安心","dip|tilt","nod|open"],
["暗い廊下で震えてたら、背後から大きな音","dip|tilt","shock"],
["金メダルだと思ったら、チョコだった","cheer|proud","shock|tilt|sad"],
["得意げに帽子を取ったら寝癖が丸見え","open|proud","scratch|turn"],
["推しに手をふったら、こっちを見てくれて大喜び","wave","cheer|jump"],
["楽しみでそわそわしていたのに、列車が運休","dip|open","sad|collapse"],
["くじで外れたけど、友達が景品をくれてうれしい","sad|collapse","cheer|jump"],
["堂々と自慢したのに、周りは誰もいない","open|proud","sad|scratch|shock"],
["再挑戦してみたら、自己ベストで大成功","proud|dip","cheer|jump"],
["楽しみにしてたのに完売、悔しくて地団駄","dip|open","stomp"],
["びっくりして飛びのいたけど、無事だとわかってホッ","shock","nod|open"],
["入試で落ち込んだあと、奮起してやる気満々","sad|collapse","proud|cheer"],
["笑顔で挨拶したら返事がなくて困惑","wave","tilt|scratch"],
["嬉しくて小躍りしてたら、カメラが回っていた","dance|wild","scratch|turn|shock"],
["失格でがっかりしたけど、判定が覆って勝った","sad|collapse","cheer|jump"],
["バイバイしたのに、帰り道が同じだった","wave","scratch|turn|tilt"],
["料理対決で自信満々、オーブンを開けてびっくり、最後に土下座","proud|open","dogeza"]]
export function grade(intent,first,last){
 const rows=intent?.motion==='A51'?['wave','scratch']:intent?.plan?.split('-')??[]
 const hit=(s,keys)=>keys.split('|').some(k=>s?.split('.').includes(k))
 return rows.length>=2&&hit(rows[0],first)&&hit(rows.at(-1),last)
}
if(process.argv[1]?.endsWith('audit-stories.mjs')){
 for(const cases of [probes,fresh,novel]){
 let passed=0
 for(const [s,a,b] of cases){
  const {intent}=readRequest(s)
  const ok=grade(intent,a,b)
  console.log(ok?'ok':'--',s,intent?.plan??intent?.motion??'-')
  passed+=+ok
 }
 console.log(passed,'/',cases.length)
 }
}
