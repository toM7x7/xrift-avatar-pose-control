"""Train a Japanese dramatic beat classifier on authored fragments, on CPU."""
import json, random, math
from collections import defaultdict
from pathlib import Path

phrases = {
 'triumph':'優勝 最高の結果 合格 合格した 合格する 合格だ 合格と判明 合格発表 受賞 当たりくじ 当たった 当選 当たり 当たっ 受かった 勝った 逆転勝利 嬉しい うれしい うれしく 受かっ 優勝した 当選した 笑顔 大当たり 最高だ やったあ ガッツポーズ 大喜び 喜ん 万歳 やったぜ 大成功 歓喜 当たる 一位 喜び 勝利 選ばれた 正解',
 'pride':'得意げ 自慢 自信満々 どや顔 ドヤ 胸を張 見せびらかす 誇らし 任せて 披露 決め顔 かっこつけ 余裕しゃくしゃく 強気 威張 鼻高々',
 'hope':'期待 待ち遠し 楽しみ 楽しそう わくわく ワクワク そわそわ まだかな 心待ち 待ちきれない うきうき ウキウキ 興奮',
 'shy':'照れ 顔が真っ赤 赤面 恥ずかし 見られ 見られて バレた ばれた 気まず ごまか きまず 笑われ 人違い 間違え 間違い 失言 褒められ ほめられ 値札 値札付き 見つかっ 見つかった 注目され 大失敗 言い間違 失態 音が出ない 入ってない 入ってなかった 気まずい ミュート チャック全開 裏返し 穴があったら',
 'down':'落選 落ち込 しょんぼり しょぼん がっかり ガッカリ 残念 失敗 なくした 夢だった 夢でした 空っぽ 品切れ キャンセル ぬか喜び 没収 ダメに ハズレ 外れ はずれ 売り切れ 負け 中止 延期 不合格 不合格だ 不合格に 落第 落選した 落選の 敗退 ダメだった だめだった 夢オチ 夢オチだった 落ちた 悲し 断られ しゅん へこむ ふられた 涙目 逃した 完売 間に合わなかった',
 'floor':'膝から 膝をつ 絶望 崩れ へたり 座り込 くずおれ 力が抜け 腰が抜け もうだめ もうダメ どん底 立ち直れない 立てない',
 'shock':'びっくり ビックリ 驚き 驚い ぎょっと 仰天 ドッキリ 飛びのく びくっ 怖い 悲鳴 不意打ち 信じられない うそでしょ びびる 目を疑う 急変',
 'confused':'きょとん キョトン はてな 困惑 困っ 首をかしげ あれれ 迷子 分からな わからな 意味不明 どうしよう 不思議 ぽかん ポカン ハテナ',
 'nervous':'緊張 不安 怯え 怖が 心配 ドキドキ どきどき 震え おそるおそる 恐る恐る おどおど ビクビク',
 'relief':'ほっと ホッ 安堵 安心 一安心 助かった 気が抜け 無事 ひと安心 セーフ 許された 許して よかった 良かった ひと息 一息 胸をなでおろす',
 'recover':'気合 気を取り直 元気 復活 立ち直 立ち上が 奮起 立て直 決意 やる気 頑張 励まされ 開き直 再挑戦 もう一度挑戦',
 'offer':'差し出 渡そ 渡す 手渡 受け取って プレゼントを贈 見せる どうぞ 握手 手を伸ば',
 'greet':'手を振 手をふ 挨拶 あいさつ こんにちは やっほ おはよう 声をかけ バイバイ さようなら またね お迎え 見送',
 'thanks':'感謝 お礼 お礼し お礼を 御礼 ありがとう お辞儀 一礼 謝っ お詫び 謝罪 おじぎ ごめん 頭を下げ すみません ぺこり',
 'apology':'土下座 平謝り 平謝 土下座する 平身低頭 謝り倒す 全力で謝 額を床 ひれ伏',
 'angry':'悔し くやし 地団駄 踏み鳴ら 激怒 怒っ 腹が立 イライラ ぷんぷん 駄々をこね',
 'jump':'ジャンプ 跳ね 飛び上 跳び上 飛び跳 ぴょん 跳躍 飛びあが',
 'dance':'リズム 踊っ 踊る 踊り ダンス ノリノリ 小躍り ビート 音に乗 ステップ',
 'rest':'寝転 寝そべ 仰向け 横にな ごろん ゴロン 大の字',
 'reject':'天気 音楽 ニュース 翻訳 予定 気温 計算 昨日 今日 明日 住所 道路 予約 データ 調べて 設定 出力 文章 書いて 料理 おすすめ 検索 方法 教えて 名前 変更 削除 デザイン'
}
# Event descriptions without emotion words. Include distractors and paired outcomes.
events={
 'down':'ファウル 反則 失格 無効 ノーカウント 取り消し 閉店 閉まって 休業 定休日 臨時休業 留守 無人 誰もいない 誰も来 空席 がらがら ガラガラ 置いていかれ 先に帰 帰ってしま 帰った 食べられて 寝坊 乗り遅れ 遅刻 逃げられ 破れた 雨天 欠航 故障 壊れ 電池切れ なくなった 目が覚め 夢だ 夢で 夢オチ 中断 消えた 忘れてきた 外した 満席 落とした 取れなかった 不在 手遅れ 終わってた 間に合わず',
 'shy':'見ていた 見てた カメラ 配信中 録画中 丸見え 生放送 注目 全員が見 マイクがオン 観客に見 目が合った 褒めて 笑い声 勘違い 人違い 別人 他人 間違って ばれて 赤くなる 裏表 逆さま ついていた',
 'triumph':'特賞 一等賞 当たり券 選出 当選した 大当たり 成功した 逆転した 受賞した 完成した 完走できた 貰えた サプライズ成功 金メダル 一番になった 優勝したよ 当たりだった 合格だった 選ばれた 拍手喝采 満点 奇跡が起きた',
 'recover':'もう一度 もう一回 やり直す やり直し やってやる リベンジ 奮い立 レッツゴー 再出発 リスタート 顔を上げ 前を向',
 'shock':'突然の音 破裂 爆音 雷 おばけ 幽霊 虫が ばったり 急に現 突然現 背後から おどろいた サプライズで',
 'relief':'間に合った 勘違いで済んだ 戻ってきた 帰ってきた 大丈夫 間一髪 助けてくれた 夢でよかった 生きてた 何ともなかった 見つけた ただの猫',
 'confused':'人が違う 予想外 なぜか どういうこと 進まない 通じない 反応がない わけがわからない 想定外 別のもの 変だ おかしい 何も起こらない',
 'reject':'だった でした ていた たのに ただけ いたんだ だよ らしい みたい それから とき ことになった になった このあと 明日だった 今日は 晴れだった 隣の席 駅の前 今日の話 読んで 文字数 文法 解説 どうやる やり方 できるか 歌詞 お店の場所'
}
for key,words in events.items():
    phrases[key]+=' '+words
classes=list(phrases)
def grams(s):
    return sorted({s[i:i+n] for n in (2,3) for i in range(len(s)-n+1)})
rows=[(grams(a+w+b),i) for i,v in enumerate(phrases.values()) for w in v.split()
      for a,b in [('',''),('とても','感じ'),('つい','ね'),('思わず','みたい'),('友人が','ところ')]]
rng=random.Random(42)
weights=defaultdict(lambda:[0.]*len(classes))
for epoch in range(24):
    rng.shuffle(rows)
    for features,y in rows:
        exp=[math.exp(sum(weights[f][i] for f in features)) for i in range(len(classes))]
        total=sum(exp)
        for i,z in enumerate(exp):
            delta=.23*((i==y)-z/total)
            for f in features:
                weights[f][i]+=delta-.0003*weights[f][i]
model={'classes':classes,'bias':[0]*len(classes),'weights':{f:[round(x*1000) for x in v] for f,v in sorted(weights.items()) if max(v)>.2}}
print('rows',len(rows),'features',len(model['weights']),flush=True)
Path('beats.json').write_text(json.dumps(model,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
