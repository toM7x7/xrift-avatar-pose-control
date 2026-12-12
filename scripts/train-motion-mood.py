"""Fit a small Japanese intent model for requests described by scene or mood.
All examples are authored here. No user history or avatar data is needed.
"""
from pathlib import Path
import hashlib
import json
import random
import re
import unicodedata

import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from threadpoolctl import threadpool_limits

rng = random.Random(810)
# Keep the amount of body movement independent of the tempo.
labels = {
    'rally': ('盛り上げたい|盛り上げよう|盛り上がる|盛り上げて|盛り上げる|盛り上がって|観客をあおる|会場を沸かす|歓声を誘う|声援に応える|応援して|応援団|声出していこう|ぶち上げ|ブチ上げ|煽って|ファンサ|みんなを鼓舞|声を出すように促す', 88, 72, 125),
    'joy': ('めっちゃ喜ぶ|喜び爆発|大喜び|喜んでいる|嬉しそう|うれしそう|嬉しくて|嬉しい|テンション高め|テンション爆上がり|テンション上がる|テンションが上がって|テンションMAX|テンションあがった|やったー|はしゃぐ|はしゃいで|大はしゃぎ|ウキウキ|わくわく|勝利を祝う|優勝した|超ハッピー|大興奮', 67, 84, 130),
    'playful': ('かわいい|可愛い|かわいく|可愛く|カワイイ|きゅんとする|キュートに|アイドルっぽい|あざとく|あざとい|にゃんにゃん|猫っぽく|猫みたいに|ネコっぽい|ゆるかわ|愛嬌たっぷり|お茶目に|甘える|甘えた|可愛らしい', 39, 22, 97),
    'proud': ('かっこよく|かっこいい|カッコよく|格好良い|カッコいい|かっこ良く|きめポーズ|決めポーズ|キメポーズ|クールな|クールに|クールで|堂々と|自信満々|どや顔で|ドヤッと|ドヤ顔|勝ち誇る|強そうな|勇ましい|ヒーローみたいに|キリッと|キメて', 0, 0, 100),
    'gentle': ('癒やす|癒して|優しく|優しげに|やさしく|穏やかに|落ち着いた|落ち着いて|リラックス|のんびりした|ゆらゆら漂う|まったり|ふわふわ|ふわりと|ふわっと|風になびく|春風みたいに|たおやかに|柔らかい雰囲気|柔らかく|軽やかに|なめらかに|しっとりと', 42, 14, 83),
    'shy': ('恥ずかしい|はずかしそう|恥ずかしそう|照れて|初々しく|照れくさそう|照れ隠し|照れる|シャイな|もじもじ|モジモジ|おずおず|人見知り|そわそわ|おどおど|緊張して|不安そう|こわごわ', 22, 13, 88),
    'reject': ('こんにちわ|こんにちは|何も|映画をみる|おいしい|テスト|なんでもいい|おまかせ|わからない|お願い|いい感じに|挨拶|前転|ジャンプ|ジャンプする|空を飛ぶ|空を飛びたい|寝たい|横になる|座りたい|転がる|握手する|手を繋ぐ|ピースサイン|走る|踊るな|何もしない|腕を組む|お辞儀してから拍手|蹴りたい|動画を作って|振り返る|スピン|一回転|かけっこ|滑る|体操|野球|手を振らない|ふざけるな|本を読む|お腹がすいた|知らない', 0, 0, 0)
}
prefix = '||とても|もう少し|その場で|ステージで|配信で|ライブで|イベントで|撮影用の|なんか|ちょっと|もっと|アバターが|アバターに|すごく|友達と|登場するときに|試しに|イベントの最後に|みんなの前で|写真で|客席を|みんなを|とびきり|全身で'
suffix = '||やつ|やつ！|感じにして|ときの動き|みたいな仕草|ポーズで|お願いします|感じがいい|ってできる？|のがいいな|動きをつけて|モーション|雰囲気で|ようにして|ところ|場面|ところを見せて|イメージ|動きにしたい'
pick = lambda s: rng.choice(s.split('|'))
norm = lambda s: re.sub(r'[\s、。,.！!？?]', '', unicodedata.normalize('NFKC',s))
# Generalize the cue words separately from the request framing. In
# particular, a crowd getting excited and the performer being happy differ.
extra = {
    'rally': '観客を熱く|会場を熱狂|熱くしよう|熱くする|お客さんを沸かせる|テンションを上げて|皆のテンションを上げたい|会場のテンションを上げる|盛り上がろう|盛りあげ|呼びかけ|声援をあおる|みんなを巻き込む',
    'joy': 'よっしゃ|うれしさ|テンション上がった|跳びはねたいほどの喜び|喜びを表現|嬉しさいっぱい|やったぜ|万感の喜び|心が弾む',
    'playful': '可愛さ|可愛らしさ|かわいさ|きゅるん|ちょこんと|ぶりっこ|ぶりっ子|小動物みたいな|愛らしく|おちゃめ|チャーミングに',
    'proud': '胸を張る|胸を張って|胸をはって|誇らしく|誇らしげ|自信たっぷりに|威風堂々|勝者の|凛々しい|びしっと|ビシッと|誇り高く|ドヤる|どやっと',
    'gentle': 'ゆらーっと|波に乗る|波に乗って|波に身を任せる|そよ風のように|風に吹かれて|くつろいで|まどろむ|のびやかに|スローな|優雅に|ゆるやかに',
    'shy': '遠慮がち|小さくなって|ひっそり|さりげなく|おとなしめに|控えめに|目立たないように|目立たない程度|もぞもぞ|照れながら|かすかに|ほんの少しだけ|微かに|小心者みたいに',
    'reject': '好きだな|この曲が好き|いい曲|この曲は|楽しかった|面白かった|今日の話|バク転|パクパク食べる|でんぐり返し|宙返り|片足で立つ|側転|腕立て伏せ|背伸び|ただの感想'
}
rows = {}
for label,(words,*_) in labels.items():
    for word in (words+'|'+extra[label]).split('|'):
        for _ in range(32):
            rows[norm(pick(prefix)+word+pick(suffix))]=label
vec = CountVectorizer(analyzer='char',ngram_range=(1,3),binary=True,min_df=5,lowercase=False)
x = vec.fit_transform(rows)
with threadpool_limits(limits=1):
    clf = LogisticRegression(C=3,max_iter=300,random_state=29).fit(x,list(rows.values()))
weights = {}
for word,coef in zip(vec.get_feature_names_out(),clf.coef_.T):
    if abs(coef).max() >= .12:
        weights[word]=np.rint(1000*coef).astype(int).tolist()
model = dict(classes=clf.classes_.tolist(),bias=clf.intercept_.round(5).tolist(),
             weights=weights,defaults={k:v[1:] for k,v in labels.items() if k!='reject'})
raw=json.dumps(model,ensure_ascii=False,separators=(',',':')).encode()
Path('motion-mood-ja-v1.json').write_bytes(raw)
print('MODEL',len(raw),hashlib.sha256(raw).hexdigest())
print('CLI_TRAIN_OK',len(rows),len(weights))
