"""Train a small Japanese movement cue classifier. CPU, no third-party data."""
import json, math, random
from collections import defaultdict
from pathlib import Path

examples = {
'dance': '小躍り ひと踊り 踊って 踊る ダンス リズムに乗る 踊りだす ノリノリ 体でビートを刻む ダンスする',
'proud': '自慢 得意げ ドヤ顔 主役 胸を張る 誇らしい 鼻高々 僕の作品 自信満々 どやっ',
'turn': 'そっぽ 顔を背ける 知らんぷり プイッ もう知らん 横を向く 見ないふり ぷいっと 拗ねる すねた',
'sad': 'しょんぼり 落ち込む がっかり 絶望 うなだれる しくじった 負けた 涙目 へこむ 悲しい',
'shock': 'のけぞる 驚いた びっくり 仰天 ええっ 目が点 嘘でしょ 信じられない まさか 急に物音',
'bow': '一礼 おじぎ お辞儀 頭を下げる 深々と礼 会釈 ぺこり 丁寧に謝る ごめんなさい 感謝の礼',
'wave': '手を振る 手をふる バイバイ 手を振って お手振り 手をひらひら またね 手を振り 見送る やっほー',
'dip': '膝を曲げる 屈伸 ひざを曲げる 膝を沈める 腰を上下 スクワット 膝を弾ませる 膝を曲げ伸ばす ぴょこぴょこ しゃがんで戻る',
'cheer': 'バンザイ 万歳 やったー 優勝だ 大喜び 両手を上げる 両腕を高く 大歓喜 ばんざい ガッツポーズ',
'scratch': '頭をかく 頭を掻く 頭をポリポリ 照れる 照れくさい 恥ずかしい 気恥ずかしい はにかむ 赤面 照れ笑い',
'stomp': '地団駄 地だんだ じだんだ 足を踏み鳴らす 足をドンドン 足をばたばた 悔しくて足踏み 左右交互に踏む だだをこねる ぷんすか足踏み',
'jump': '飛び跳ねる 跳び跳ねる ジャンプ 飛び上がる ぴょんと跳ぶ 両足で跳ぶ その場で跳ねる 跳び上がる 高く飛ぶ 飛び跳ねて',
'collapse': '崩れ落ちる 崩れ落ち 膝から崩れる へたり込む 膝をつく 膝から落ちる 膝が抜ける がっくりと膝をつく くずおれる 力が抜けて膝をつく',
'dogeza': '土下座 どげざ 平身低頭 地面に両手をついて謝る 床に頭を下げる 膝をついてお辞儀 平伏する 全身で謝る 額を床に近づける 最上級の謝罪',
'wild': '激しいダンス 激しく踊る 激しく踊って 踊り狂う キレキレのダンス 全力で踊る 爆踊り ノリノリで暴れる 激しく踊りまくる 踊りまくる',
'reject': '静止 無表情 こんにちは 手紙 今日は晴れ 歩く 振り向く 下を向く しゃがみ待機 右手だけ 動かない 何もしない 棒立ち'
}
classes=list(examples)
def grams(s):
    return sorted({s[i:i+n] for n in (2,3) for i in range(len(s)-n+1)})
rows=[(grams(prefix+w+suffix),classes.index(c)) for c,words in examples.items()
      for w in words.split() for prefix,suffix in (('',''),('突然','感じ'),('ちょっと','みたいに'),('思いっきり','ポーズ'))]
weights=defaultdict(lambda:[0.]*len(classes))
rng=random.Random(55)
for epoch in range(28):
    rng.shuffle(rows)
    for words,y in rows:
        scores=[sum(weights[w][i] for w in words) for i in range(len(classes))]
        exp=[math.exp(x) for x in scores]
        for i,z in enumerate(exp):
            step=.19*((i==y)-z/sum(exp))
            for w in words:
                weights[w][i]+=step-.0005*weights[w][i]
result={'classes':classes,'bias':[0]*len(classes),
        'weights':{w:[round(x*1000) for x in v] for w,v in sorted(weights.items()) if max(v)>.17}}
print('examples',len(rows),'features',len(result['weights']))
Path('scene-cues.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
