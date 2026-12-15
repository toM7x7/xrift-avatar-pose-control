"""Run with Python on a Colab CPU. Only original examples and public MIT weights.
The last three per label form a development split. The external audit stays separate.
"""
import base64
import json
import numpy as np
from huggingface_hub import hf_hub_download
from safetensors.numpy import load_file
from tokenizers import Tokenizer
from sklearn.linear_model import RidgeClassifier
from pathlib import Path
from scipy.sparse import csr_matrix, hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score

examples = {
 "joy": "嬉しい 喜ぶ 嬉しさが爆発 やったー うれしい 大喜び ハッピー 最高だ 歓喜 合格した 一位を取れた 当選 夢が叶った ついに成功 ゲームクリア 優勝 お祝い 幸せ テンションが上がる 万歳したい ご機嫌 やったね 勝った 宝くじが当たる 飛び上がるほどの喜び 解放感 奇跡が起きた ついに手に入れた 今までで一番良い日",
 "pride": "自慢 誇らしい 得意げ 見せびらかす 勝ち誇る カッコつける 俺様 天才 最強 ヒーロー 登場をアピール キメ顔 格好よく決める どうだ ドヤ顔 ドヤる 自信満々 褒めてほしい 自分に酔う 注目されたい 堂々と 俺についてこい 勝利を見せつける 凱旋 威張る 王者の風格 主役は私 偉そうな態度",
 "tease": "煽る あおり 挑発 からかう 小馬鹿にする ムカつく感じ うざい ウザい いじわる ちょっと生意気 憎たらしい ざまあみろ ニヤニヤ 煽り散らかす マウントを取る 調子に乗る 言い返す 調子こく どやどや 余裕ぶる いたずらっ子 ざまぁ 勝って相手を煽る からかって遊ぶ 嫌味ったらしい 煽り気味に喜びたい 皮肉っぽい勝利宣言 腹の立つガッツポーズ",
 "hope": "楽しみ 期待 わくわく ドキドキして待つ そわそわ 待ち遠しい まだかな 待てない うずうず 早く会いたい 遠足の前日 開封する プレゼントをもらう 何が出るかな 当たりそう あと一歩 いよいよ出番 大好きな人がいる チャンス到来 目を輝かせる 気になる 見つけた 希望に胸が膨らむ 初めてのデート もうすぐ始まる ガチャを引く これから本番 明日が楽しみ",
 "relief": "安心 ほっとする 一安心 胸をなでおろす 安堵 肩の力が抜ける ぎりぎり間に合った 緊張が解ける よかった 助かった 危なかった 落ち着いた 満足 平和 ひと息 無事だった セーフ 何事もなかった 生き返った 解決した もう大丈夫 救われた 事なきを得た なんとか耐えた ふう やっと終わった 間一髪だった 難を逃れた",
 "sad": "落ち込む がっかり 残念 しょんぼり 悲しい つらい 失望 絶望 寂しい 泣く 落胆 敗北 断られた 振られた 失敗 負けた 取れなかった 壊れた 外れた なかった 誰もいない 約束を忘れられた 消えた 台無し 何も入ってない 最悪 散々な目に遭う ひとりぼっち もうだめ 報われない 空っぽ テストで赤点 心が折れた",
 "tired": "疲労 くたくた へとへと 疲れた 脱力 ぐったり もう限界 しんどい だるい 無気力 もう無理 倒れそう ヘロヘロ 力尽きた 電池切れ エネルギー切れ 残業明け 溶ける 体力ゼロ 充電切れ 消耗した 糸が切れる 動けないくらい疲れた バテた 疲れがどっと来た 重力に負ける 足に力が入らない ふにゃふにゃにとろける",
 "sleep": "眠い うとうと ねむい 寝落ち あくび おやすみ 眠気 睡魔 爆睡 寝たい 二度寝 まぶたが重い ごろごろ 昼寝 朝が弱い 眠る ベッドにダイブ お布団に入る 深い眠り 夢の中 寝不足 居眠り いつの間にか寝ていた 徹夜した もう寝ます こっくりこっくり 眠たくなった 熟睡",
 "anger": "怒り 不機嫌 ぷんぷん プンプン ぶちぎれ 激怒 いらいら ふざけんな 腹が立つ イライラ 許さない 我慢できない 嫌だ やだやだ 抗議 駄々をこねる 悔しい くやしい ぷんすか むしゃくしゃ むっとする 大暴れ 理不尽 納得いかない もう知らない 激おこ 邪魔された 怒りが爆発 むかついた",
 "shy": "照れた 照れ隠し 恥ずかしい 赤面 はにかむ 恥じらい もじもじ 照れくさい てれる 初々しい 褒められた ほめられた 好きと言われた 好きな人の前で 告白された 甘える かわいく ぶりっ子 照れ笑い 視線をそらす シャイ モジモジ こそばゆい デレデレ 照れながら 可愛いポーズ 好意を向けられる 頬が赤くなる",
 "awkward": "気まずい 気まずさ 誤魔化す ごまかす ごまかし笑い やらかした 失言 ばれた 人違い 間違えた 見られた 勘違い 噛んだ スベった 場が凍る 黒歴史 挙動不審 恥をかいた 失態 隠したい 知らんぷり そそくさ 見なかったことにして 愛想笑い 事故った うっかり 取り繕う 恥ずかしい失敗 フリーズしてしまった",
 "shock": "驚く びっくり 仰天 衝撃 まさか ショック ぎょっとする ドキッとした ビクッ ええっ 突然現れる いきなり呼ばれる とんでもない 予想外 唖然 信じられない 嘘でしょ 気づいた 大きな音 思わずのけぞる サプライズ 二度見する あっと気付く バレそう 雷が落ちる ポカーン まじですか 背後から声がした",
 "confused": "困惑 混乱 戸惑う 迷う はてな どうしよう わからない 何これ なんで あれれ えっ 疑問 もしかして 考える 考え込む 不思議 納得できない 意味不明 理解できない きょとん 困った 迷子 どっちだろう 何かがおかしい 呆れる どういうこと 何が起きたの 謎だらけ",
 "fear": "怖い 怯える こわい 恐怖 震える ビビる 身をすくめる お化け 幽霊 ホラー 逃げたい 助けて 恐る恐る 隠れる 見つかりたくない おどおど 怯えた びくびく 妖怪 怖がり 後ろに何かいる 肝試し 悲鳴を上げる こわごわ 怪物が迫ってくる 腰が抜ける 暗闇で物音 悪夢を見た",
 "nervous": "緊張 焦る あせる オロオロ あたふた 不安 あがり症 心配 パニック ハラハラ どきどき そわそわする 初舞台 結果発表を待つ 人前に出る 遅刻しそう 急いで アタフタ ばたばた なかなか落ち着かない 大勢に注目される 発表の直前 そっと様子を見る 手に汗握る プレッシャー いても立ってもいられない 自信がない",
 "sorry": "謝る 謝罪 ごめんなさい すみません 申し訳ない 反省 お詫び 許して 平謝り 大失敗した お願い 懇願 おねだり 頼む 一生のお願い どうかお願いします 頭を下げる お許しを すまん 陳謝 お願いします 謝りたい 大変失礼しました 勘弁してください ごめんね 許しを請う ぺこぺこ 全力の謝罪",
 "thanks": "感謝 ありがとう 感激 ありがと お礼 敬意 恩返し ありがとうございます 心から感謝 サンキュー 助けてもらった お世話になりました どうもありがとう 丁寧なお礼 お疲れ様です ありがたい 立派な挨拶 礼儀正しい ありがとうを伝える 感謝でいっぱい おかげさまです 拝む 助かりました 感謝の気持ち いつもありがと お辞儀で感謝 お世話になった方へ 本当にありがとう",
 "greet": "挨拶 やあ おはよう こんばんは 久しぶり こんにちは またね さようなら おかえり 再会 出会う 友達を見かけた 挨拶する やっほー バイバイ 見送る お別れ 呼び止める ようこそ 親友に会う いらっしゃい ただいま はじめまして 見覚えがある人 知り合いが来た また会おう 遠くから呼ぶ 仲間を出迎える",
 "support": "応援 ファイト がんばれ 頑張って 元気を出して 励ます 労う 慰める エールを送る 大丈夫だよ 背中を押す 共感 同意 うんうん わかる そうだね 納得 寄り添う すごいね にこやか 拍手を送る 力づけたい 褒める 優しく 励まし 友達を元気づけたい 落ち込んだ人を慰めたい 先輩を応援したい",
 "laugh": "笑う おかしい 爆笑 ツボに入る 大笑い 笑い転げる 腹を抱える 笑いが止まらない 笑いをこらえる 吹き出す 爆笑した 草生える 笑いすぎる 笑った ゲラゲラ ウケる にやける ツッコミ おもしろすぎる めちゃくちゃ笑った なんでやねん 腹筋崩壊 笑いを堪える くすくす 笑い死ぬ 涙が出るほど笑った ぷっと吹いた",
 "weird": "ふざける おふざけ 変な動き ヘンテコ 不気味 奇妙 クセが強い シュール ボケる ギャグ ウケ狙い おもしろい ネタ 変顔 珍妙 お笑い 面白いポーズ 茶番 バグる ラグ 回線落ち 壊れた人形 ふざけた感じ おどける お調子者 コント 意味不明な動き 唐突な奇行 変人 おバカ",
 "float": "風に揺れる ふわふわ くねくね 水中 ゆらゆら 漂う 浮遊 軽やか 波のよう クラゲ 海藻 マリオネット 糸で操られる 洗濯物 なびく 揺らめく 酔っぱらい 千鳥足 よろよろ ぐらぐら ふらふら バランスを取る 柳のよう ゆったり そよ風に吹かれる 風船みたい 酔っ払う 木の葉のように",
 "party": "ダンス 踊る パーティー 音楽でノリノリ はしゃぐ ノリノリ リズムを刻む 大騒ぎ 盛り上げる お祭り ライブ フロアを沸かす 狂喜乱舞 アイドル 一緒に盛り上がる ディスコ テンション爆上げ ステージで舞う ハイテンション ビートに合わせる 全身でノる テンション高く フィーバー 歓声を浴びる サビで弾ける 祭りだ 楽しく踊りたい リズミカルな動き",
 "reject": "明日の天気 翻訳 レシピを教えて 意味を説明 計算して ニュース 今何時 写真を撮って 質問です こんにちはという言葉 価格 商品を購入 猫 犬 机 椅子 音楽を作る プログラム 無関係 文字列 テスト 入力 なんでも 料理 サッカー 野球 今日はいい天気 走る 作って 色を変えて 例文です 山田太郎 大阪の天気 カレーの作り方 画像を作って"
}

revision = '95b3d9c80a7ccf604e2b5daee7b1b3eed6b1a9d3'
def get(name):
    return hf_hub_download('hotchpotch/static-embedding-japanese',
                           '0_StaticEmbedding/'+name, revision=revision)

# Preserve subword magnitudes. After a linear projection, mean pooling commutes
# with the head, so the full embedding table is unnecessary at inference time.
embedding = next(iter(load_file(get('model.safetensors')).values()))
tok = Tokenizer.from_file(get('tokenizer.json'))
vocab = json.loads(tok.to_str())['model']['vocab']
assert embedding.shape[0] >= len(vocab)
embedding = embedding[:len(vocab)]
def ids(s):
    return tok.encode(s, add_special_tokens=False).ids
train, dev = [], []
for label, group in examples.items():
    rows = [(s,label) for s in group.split()]
    train.extend(rows[:-3])
    dev.extend(rows[-3:])

# A second batch of original situation cues. Hold back the same development
# examples and keep externally authored prompts out of all training jobs.
events = {
 "joy":"幸運 吉報 当たり 祝福 おめでとう 勝利 朗報 いい知らせ 昇進 絶好調 嬉し泣き 上機嫌 実った 難関突破 楽しさがこみ上げる 小躍り 受かった 推しが出た 内定をもらう 目標達成 奇跡の大逆転 大成功 チケットが取れた 天国じゃん 愉快",
 "pride":"名人 自慢話 スポットライト 決める キラキラ 英雄 超人 格好いい 魅了する ポーズを決める 華麗な登場 自画自賛 最高の俺 勝者 ふんぞり返る 私を見て 余裕の表情 スター気取り 気取って 偉そう 得意満面 自信たっぷり",
 "tease":"見下す 嘲笑う ふざけて勝つ 調子に乗ってはしゃぐ 嫌味な喜び 煽り勝ち 嫌われそうな自慢 嫌な笑い お前の負け〜 どんなもんだい しつこく自慢する キザなアピール 舐めた態度 高笑い",
 "hope":"期待感 じれったい 届くのを待つ 行列に並ぶ 興味津々 好奇心 準備万端 早くしたい やるぞ 初挑戦 気合を入れる 意欲満々 やる気満々 大好きなものを発見 好きな人を見つけた 待ってる いよいよ目的地 早くして",
 "relief":"一件落着 胸のつかえが取れた やれやれ 助かる 拍子抜け 無事に着いた 生還 安全 帰れた 危機一髪 終わった 息抜き 余裕 深呼吸 力が抜ける なんだよかった 間に合う ギリセーフ",
 "sad":"負け 憂鬱 泣きそう 惨敗 不合格 破局 失恋 切ない しぼむ ダメだった 最下位 誰もいなかった もう諦める 心が痛い 寂しげ 虚しい 退屈 静まり返る 静寂 相手にされない 売り切れ 休日出勤 全部なくした 間に合わず 帰ってしまう がっくり 絶句 がらんとしていた 忘れ物をした バッドエンド 帰りたい",
 "tired":"ガス欠 気力を失う 脱力感 へなへな 倦怠感 とろける 疲れ切る ぐにゃり 膝から崩れる 充電がない 消耗 エネルギーが尽きる 敗れて倒れ込む やる気が出ない 限界を超えた 重い体 仕事帰り バッテリー残量ゼロ 限界突破で倒れる",
 "sleep":"就寝 寝ぼけて 寝息 大あくび 眠たげ 眠る寸前 冬眠 二度寝する 夜更かし ベッド 寝起き 就寝前 仮眠 深夜まで作業",
 "anger":"不満 むかむか 不服 怒っちゃった むすっと くやしさ もう怒った 怒鳴りたい 立腹 逆ギレ 叱られてすねる 拗ねる ずるい なんで私だけ 不公平 癇癪 だだっ子 地獄のイライラ ふてくされる おかんむり ぶすっと 怒り心頭",
 "shy":"照れ笑いする キュンとした 両思い 恋心 大好き 片想い 恥ずかしがり屋 顔が赤い はにかんでいる 赤くなる 照れくさそう くすぐったい 認めてもらえた 嬉しいけど素直に言えない 告白する 好きなんです 惚れた 推しに名前を呼ばれた",
 "awkward":"ミスした こっそり すべった 知らない人だった 誰も笑わない 思い違い 取り違え バレる 発覚 間違いを指摘される 見つかってしまった 顔を隠す 知らん顔 そっぽを向く 失敗を隠す 聞かれていた 大恥をかく 大失態 恥さらし すっとぼける",
 "shock":"吃驚 ビックリ 驚き 不意打ち 爆音 大きな物音 いきなり やばい 意外 気がついた びっくり仰天 背中を押された 見てはいけないものを見た 突然の出来事 誰かに呼ばれた 信じられないことが起きる 目を疑う 異変 奇跡に驚く 冗談でしょ",
 "confused":"おかしいな 何が起こった 理解不能 置いてけぼり 思考停止 空気が読めない どこだっけ 選べない 判断に迷う ちんぷんかんぷん 首をかしげたくなる わかっていない わけがわからない なんのこと えーと 話についていけない 頭が真っ白",
 "fear":"怪談 ぞっとする 幽霊屋敷 心霊現象 見えない何かに怯える びびった 怪しい人影 ビクビク ドキッ 暗闇 不安な夜 緊張で震える 物陰に隠れる 見つかったら終わり",
 "nervous":"慌てる 焦り 焦った 緊張感 初日 視線を感じる 注目の的 追い込まれる 時間がない 人見知り 面接 大事な場面 全員から見られる 初対面 まごまご まずい 順番が回ってきた どうしたらいいの 発表会 落ち着きがない",
 "sorry":"許しを乞う 遅刻して謝る 猛省 償い すいません 私のせい 無礼 頼み込む ごめん 間に合わなくて申し訳ない 悪かった 勘弁して 反省しています",
 "thanks":"おかげで助かった 命の恩人 恩を返す ありがたや ありがとうね もらってうれしい どうもどうも 頭が上がらない 感謝を込めて 丁寧に一礼 礼をする 尊敬 感謝したい",
 "greet":"友人と出会う 顔見知り 友だち 待ち合わせ お出迎え おひさしぶり 出迎える おーい 呼びかける こっちだよ また会えた 友人に気がつく 声をかける 挨拶をする 親しい仲間 お客さんを迎える 久々に顔を合わせた 仲間が合流する 初めて会う人",
 "support":"ファン 声援 頑張れ フレーフレー あと少し いいぞ いけいけ 救いたい 推す 推し活 拍手喝采 声をかけて励ます 背中を押したい お見事 仲間に賛成 同調 うなずく 応援団 ヨイショする",
 "laugh":"抱腹絶倒 つられて笑う ツボ 笑いが込み上げる 楽しい冗談 お腹が痛いくらい笑う ウケた おもしろすぎ 爆笑問題 笑顔 にっこり 笑みがこぼれる",
 "weird":"シュールなボケ 冗談 一発芸 キモい ナンセンス ヘンテコなこと ネタ披露 奇妙な生き物 面白おかしく 道化 ピエロ コメディ 奇行 不思議な動き カオス 狂った おもしろダンス",
 "float":"ぷるぷる ぐにゃぐにゃ プリン スライム とろとろ やわらかい 風に流される 海の中 波間 軟体生物 液体 ふにゃふにゃ やじろべえ くねる 海の生き物 ユラユラ よっぱらって 船酔い 浮かぶような感じ ふわり",
 "party":"元気いっぱい 陽気 ノリがいい アゲアゲ テンション高い 盛り上がる はじける お祭り騒ぎ じっとしてられない 体が勝手に動く リズムにのる 動き続ける 音にあわせる ロック ラッパー アイドルのライブ",
 "reject":"文字の書き方 図形 ニュースを読む ファイル形式 内容は何 言葉の意味を解説 パソコン 予定表 何ですか 音楽を流す 今日は晴れです 保存したい 天気が良かった 乗り物 漫画の題名 おすすめの映画 服を替える ラーメンを食べる 車に乗る 文字を打つ 身長の設定 ゲームを遊ぶ"
}
for label, group in events.items():
    train.extend((s,label) for s in group.split() if s not in examples[label].split())


scenes = json.loads(Path("scripts/acting-scenes.json").read_text(encoding="utf8"))
for key, phrases in json.loads(Path("scripts/acting-metaphors.json").read_text(encoding="utf8")).items():
    scenes[key].extend(phrases)
new_examples = json.loads(Path("scripts/acting-subtext.json").read_text(encoding="utf8"))
subtext = {s for phrases in new_examples.values() for s in phrases}
for key, phrases in new_examples.items():
    scenes[key].extend(phrases)
used = {s for s,_ in train+dev}
for label, examples_list in scenes.items():
    for text in examples_list:
        if text not in used:
            train.append((text,label))
            used.add(text)
assert len(set(s for s,_ in dev) & set(s for s,_ in train)) == 0

def features(rows):
    return np.array([embedding[ids(s)].mean(axis=0) for s,_ in rows])
X, D = features(train), features(dev)
y, target = [k for _,k in train], [k for _,k in dev]
vec = TfidfVectorizer(analyzer='char', ngram_range=(1,3), binary=True, min_df=2)
# Use the same word/character space for the base and enriched teachers.
# Average the two heads before packing. Inference still costs one dot product.
core = [(s,k) for s,k in train if s not in subtext]
vec.fit([s for s,_ in core])
M = vec.transform([s for s,_ in train])
N = vec.transform([s for s,_ in dev])
base = RidgeClassifier(alpha=1).fit(M,y)
print('shapes',embedding.shape,len(train),len(dev),'char baseline',accuracy_score(target,base.predict(N)))
mask = np.array([s not in subtext for s,_ in train])
scale = np.sqrt((X[mask]**2).sum(axis=1).mean())
def fit(rows,semantic):
    a, b = np.sqrt(semantic)/scale, np.sqrt(1-semantic)
    combined = hstack((csr_matrix(X[rows]*a), M[rows]*b))
    head = RidgeClassifier(alpha=1., class_weight='balanced', solver='lsqr').fit(combined,np.array(y)[rows])
    head.coef_[:,:X.shape[1]] *= a
    head.coef_[:,X.shape[1]:] *= b
    return head
teacher = fit(mask,.5)
validation = hstack((csr_matrix(D), N))
best = None
for share in (.25,.5,.75):
    head=fit(np.ones(len(train),dtype=bool),share)
    assert list(head.classes_) == list(teacher.classes_)
    for mix in (0., .15, .35, .55, .8, 1.):
        values = teacher.decision_function(validation)*(1-mix)+head.decision_function(validation)*mix
        correct = int((target == teacher.classes_[np.argmax(values,axis=1)]).sum())
        top3 = sum(k in teacher.classes_[np.argsort(row)[-3:]] for k,row in zip(target,values))
        print('semantic share',share,'subtext mix',mix,'correct',correct,'top3',top3)
        if not best or (correct,top3,mix)>best[0]:
            best=((correct,top3,mix),head,share)
(_,_,mix),clf,share=best
print('selection',share,mix)
# Score new captions without using their own label. The frozen core
# vocabulary also excludes those captions. Only corroborated phrases
# supplement the literal evidence used by the director.
supported = set()
extra = np.flatnonzero(~mask)
fold = np.arange(len(extra))%5
for k in range(5):
    held = extra[fold==k]
    rows = np.ones(len(train),dtype=bool)
    rows[held] = False
    student = fit(rows,.25)
    vals = student.decision_function(hstack((csr_matrix(X[held]), M[held])))
    for idx,scores in zip(held,vals):
        a,b = np.argsort(scores)[-2:]
        phrase,label = train[idx]
        if student.classes_[b]==label and scores[b]-scores[a]>.1:
            supported.add(phrase)
print("selection out-of-fold",len(supported),"of",len(extra))
if mix==0:
    print("Retaining the base head and supplementing its caption index")
clf.coef_=teacher.coef_*(1-mix)+clf.coef_*mix
clf.intercept_=teacher.intercept_*(1-mix)+clf.intercept_*mix
alpha=beta=1.
# Project each token through the fitted semantic head, followed by the rows
# for lexical features. Per-row symmetric scaling limits quantization loss.
W = np.vstack(((embedding*alpha) @ clf.coef_[:,:X.shape[1]].T, beta*clf.coef_[:,X.shape[1]:].T))
W -= W.mean(axis=1,keepdims=True)
peaks = np.maximum(1,np.ceil(abs(W).max(axis=1)*4096))
Q = np.round(W*127/(peaks[:,None]/4096)).astype('i1')
bias = clf.intercept_ - clf.intercept_.mean()
def infer(text):
    ix = ids(text)
    R = vec.transform([text])
    v = R.indices+len(vocab)
    return ((Q[ix]*peaks[ix,None]).mean(axis=0) + R.data @ (Q[v]*peaks[v,None]))/(4096*127) + bias
pred = [clf.classes_[np.argmax(infer(s))] for s,_ in dev]
print('int8',accuracy_score(target,pred),'top 3',np.mean([k in clf.classes_[np.argsort(infer(s))[-3:]] for s,k in dev]))
print('dev strongest percentiles', np.percentile([infer(s).max() for s,_ in dev],[5,25,50,75]))
print('errors',[(s,k,str(p)) for (s,k),p in zip(dev,pred) if p!=k][:8])
for s in ['得意満面','テンション爆上がり','カレーライス','うれしいけど悔しい']:
    scores=infer(s)
    print(s,ids(s),[(str(clf.classes_[i]), round(float(scores[i]),4)) for i in np.argsort(scores)[-3:]])
pack = lambda a: base64.b64encode(a.tobytes()).decode('ascii')
data = dict(examples=[[s for s,y0 in train if y0==k and ((s not in subtext and len(s)<=8) or s in supported)] for k in clf.classes_],
            labels=list(clf.classes_),bias=bias.tolist(),tokens=[t for t,_ in vocab],
            grams=vec.get_feature_names_out().tolist(),idf=pack(np.round(vec.idf_*4096).astype('<u2')),
            costs=pack(np.round(-np.array([v for _,v in vocab])*2048).astype('<u2')),
            scale=pack(peaks.astype('<u2')),weights=pack(Q),revision=revision)
assert peaks.max()<65536 and min(v for _,v in vocab)>-32
print('ngrams',len(data['grams']))
with open("imagination.json","w",encoding="utf8") as f:
    json.dump(data,f,separators=(',',':'),ensure_ascii=False)
