import {readRequest} from '../service/request.mjs'
import {grade} from './audit-stories.mjs'
export const development=[["駅でじゃあねしたのに、乗る電車が一緒だった","wave","turn|scratch|tilt"],
["会心の一発ギャグで会場がシーン","open|proud","turn|scratch|sad"],
["テレビの収録でかっこつけてたらチャック全開","proud|open","scratch|turn"],
["渾身のモノマネがスベった","open|proud","scratch|sad|turn"],
["念願の世界征服、結局夢オチ","cheer|proud","sad|tilt|shock"],
["推しがこっちを見てくれた！","shock|tilt","cheer|jump|scratch"],
["スマホがないと焦ったら手に持ってた","tilt|shock","scratch|nod|turn"],
["くじ引きで特賞を引いたのにぬか喜びだった","proud|cheer","sad|collapse"],
["張り切って入場したら会場を間違えた","open|proud","scratch|turn"],
["お化けが出たかと思えば自分の影","shock|tilt","scratch|nod|turn"],
["ダンス配信してたのにずっとミュート","dance|wild","scratch|shock|sad"],
["余裕ぶってたら足元がすくんだ","proud|open","tilt|shock|collapse"],
["やっとの思いで到着、まさかの臨時休業","open|dip|cheer","sad|collapse"],
["優勝スピーチの途中で頭が真っ白","proud|cheer|open","tilt|shock"],
["絶望のどん底からまさかの大逆転","sad|collapse","cheer|jump|proud"],
["サプライズでお祝いしてもらって感激","shock|open","cheer|bow|jump"]]
export const trial=[["ばいばいしたあとまた改札でばったり","wave","scratch|turn|tilt"],
["頑張ってチケットを取りに来たら本日完売","dip|open","sad|collapse"],
["自慢の手品を披露したら誰も拍手してくれなかった","proud|open","scratch|sad"],
["優勝カップをもらった直後に失格になった","cheer|proud","sad|collapse"],
["スマホを探し回ってたけどポケットに入っていた","tilt|shock","scratch|turn|nod"],
["渾身の挨拶をしたら人違い","wave","turn|scratch"],
["大好きなアイドルと目が合った","shock|tilt","cheer|jump"],
["余裕で勝てると思っていたら惨敗","proud|open","sad|collapse"],
["緊張でスピーチの内容が吹っ飛んだ","tilt|proud|open","shock|tilt"],
["諦めかけたその時に救世主が現れた","sad|collapse","cheer|proud|jump"],
["びっくり箱の中から当たり券が出てきた","shock|tilt","cheer|jump"],
["ファッションショーでキメたのに服が裏返し","proud|open","scratch|turn"]]
export const roundThree=[["駅前でまた明日って別れたのにホームでばったり","wave","scratch|turn|tilt"],
["クラスで得意のダジャレを披露したら反応ゼロだった","proud|open","scratch|sad|turn"],
["絶望の淵にいた僕に救いの手が差し伸べられた","sad|collapse","cheer|proud|jump"],
["推しからまさかの指ハートが飛んできた","shock|tilt","jump|cheer|scratch"],
["遠路はるばる来た水族館がなんと休館日","open|dip","collapse|sad"],
["ポーズを決めた途端にスカートのタグが見えちゃった","proud|open","scratch|turn"],
["幽霊騒ぎの正体はガラスに映った自分だった","shock|tilt","nod|scratch|turn"],
["大勝利の余韻に浸る僕、審判からまさかの取り消し","proud|cheer","sad|collapse"],
["元気に挨拶した相手が知らない相手でごまかす","wave","turn|scratch|bow"],
["司会を任され人前で頭が真っ白になる瞬間","tilt|dip|proud","tilt|shock"],
["リズムよく踊ってたら観客がドン引きしてた","dance|wild","scratch|sad|turn"],
["優勝したと思いきや表彰台から落っこちた","proud|cheer","collapse|shock"],
["探し回った鍵が上着のポケットにあったよ","tilt|shock","turn|scratch|nod"],
["大好きな人が私の名前を呼んでくれた","shock|tilt","cheer|scratch|jump"],
["仲間とはぐれて心細かったけど見つけてもらえて一安心","sad|tilt","nod|dip|cheer"],
["自信満々の漫才で笑いの渦を巻き起こした","proud|open","cheer|jump|proud"],
["驚いた拍子に宝箱から大当たり券を発見","shock|tilt","cheer|jump"],
["待ちに待った福袋、まさかの販売終了です","open|dip","sad|collapse"],
["へとへとで帰ってきたら誕生日のお祝いが待っていた","sad|collapse","cheer|jump|shock"],
["やっと初勝利かと思いきや全部夢でした","cheer|proud","sad|collapse|tilt"]]
export const holdout=[["お別れを告げた友人とまさかの同じバスに乗り込む","wave","turn|scratch|tilt"],
["余裕しゃくしゃくで挑んだのに初戦で敗退した","proud|open","sad|collapse"],
["憧れの先輩がこちらを見てウインク","shock|tilt","scratch|cheer|jump"],
["アイドルのライブでこっちに投げキッスがきた","shock|tilt","cheer|jump|scratch"],
["携帯をなくしたと思い交番まで来たら自分の手にあった","tilt|shock","turn|scratch|nod"],
["届いた荷物をわくわくして開封したら中身が空","open|dip","sad|shock|collapse"],
["逆転の一打で優勝、と思ったら審判に取り消された","proud|cheer","sad|shock|collapse"],
["徹夜で待った限定フィギュアが目の前で完売した","dip|open","sad|collapse"],
["決めポーズを見せたところでシャツが前後逆だとわかった","open|proud","turn|scratch"],
["もうダメだと思った瞬間に味方が現れてくれた","sad|collapse","jump|proud|cheer"],
["ホールの真ん中で踊りまくり、最後は拍手喝采","wild|dance","cheer|bow|proud"],
["挨拶したら相手は等身大パネルだった","wave","scratch|turn|tilt"],
["得意げにギターソロを弾き終えたら会場は無反応","open|proud","turn|scratch|sad"],
["頭上から物音がして見上げたらただの見間違い","shock|tilt","nod|turn|scratch"],
["人混みで迷子、家族と合流できてほっとした","sad|tilt","nod|cheer"],
["クタクタで帰宅したのに愛犬に飛びつかれて元気百倍","collapse|sad","jump|proud|cheer"],
["待ち望んだ初日の上映が急きょ中止だった","open|dip","sad|collapse"],
["自信満々に登壇してマイクを握った途端に記憶が飛んだ","open|proud","tilt|shock"],
["くたくたで座り込んだ時に仲間が来てくれた","collapse|sad","proud|jump|cheer"],
["どん底から奇跡の復活を果たし観客に応える","collapse|sad","wave|cheer|proud"]]
export function audit(inputs){
 let count=0
 for(const [text,a,b] of inputs){
  const r=readRequest(text)
  const ok=grade(r.intent,a,b)
  count+=Number(ok)
  console.log(ok?'ok':'--',text,r.intent?.plan??r.intent?.motion)
 }
 console.log(count,'/',inputs.length)
 return count
}
if(process.argv[1]?.endsWith('audit-director.mjs'))for(const rows of [development,trial,roundThree,holdout])audit(rows)
