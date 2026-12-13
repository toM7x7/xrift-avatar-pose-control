"""Classify a Japanese phrase into a reusable motion component."""
import hashlib, json
from pathlib import Path
from random import Random
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from threadpoolctl import threadpool_limits

forms = {
    "wave":"手を振って|手を振る|手をふる|手をふって|バイバイ|手を振り|バイバイして|手をひらひら|手を振って挨拶|手を振る挨拶|手を振りたい",
    "bow":"お辞儀|ぺこり|頭を下げる|礼をする|お辞儀して|一礼|おじぎ|会釈|礼をして|ぺこっとお辞儀|頭を下げて|一礼して",
    "cheer":"万歳|バンザイ|ばんざい|両手を上げる|両腕を上げる|両手を上げて|両腕を高く上げて|両手を頭上に上げる|バンザイする",
    "open":"両腕を広げて|手を広げる|腕を開く|腕を横に開く|両手を横に広げる|両手を広げて|両腕を開いて|腕を広げる|歓迎する|迎える",
    "reach":"手を前に出す|手を前に伸ばす|腕を前に出して|腕を前に伸ばして|手を前へ伸ばす|手を差し出す|手を差し出して|手を前に出して",
    "nod":"頷く|頷いて|うなずき|うなずいて|うなずく|こくり|うんうん|首を縦に振って|首を縦に振る",
    "tilt":"首をかしげる|首を傾げて|小首を傾げる|顔を傾ける|首を横に傾けて|首をかしげて",
    "scratch":"頭をかく|頭を掻いて|頭を掻く|頭をかいて|頭をぽりぽり|頭をポリポリ|こめかみをかく",
    "dip":"屈伸|屈伸する|膝を曲げ伸ばし|上下に揺れる|スクワット|軽く弾む|ぴょんぴょん|弾み|弾んで|上下に弾む|上下に揺れて|リズムに乗る|膝を弾ませて",
    "sway":"左右に揺れる|腰を左右に振って|横に揺れて|左右に揺れ|腰を左右に揺らす|左右に揺れて|横揺れ|体を左右に振る|左右に体を揺らして",
    "dance":"踊る|ダンス|踊って|踊り|ダンスする|ダンスして|踊ってみて|リズムに合わせて踊る|おどる",
    "reject":"歩く|走る|ジャンプ|飛ぶ|手を振らない|手を下ろす|拍手|くるくる回る|横になる|おはよう|ピース|しゃがむ|前屈|土下座|歌う|空を見る|話す|肩を組む|蹴る|手を腰に当てる|お辞儀しない"
}
rng=Random(1214)
rows={}
for label, phrases in forms.items():
    for phrase in phrases.split("|"):
        for _ in range(50):
            prefix=rng.choice("||軽く|その場で|大きく|小さく|ゆっくり|深く|速く|楽しそうに|照れくさそうに|嬉しそうに|笑顔で|ちょっと|元気に|リズミカルに|最後に".split("|"))
            suffix=rng.choice("|||する|お願い|して|してください|みて|ほしい|動き|感じで|ポーズ|したい|みたいに|てね|ようにして".split("|"))
            rows[prefix+phrase+suffix]=label
vec=CountVectorizer(analyzer="char",ngram_range=(1,3),binary=True,min_df=9)
x=vec.fit_transform(rows)
with threadpool_limits(limits=1):
    clf=LogisticRegression(C=3,max_iter=300).fit(x,list(rows.values()))
weights={k:np.rint(row*1000).astype(int).tolist() for k,row in zip(vec.get_feature_names_out(),clf.coef_.T) if np.max(abs(row))>=.13}
raw=json.dumps(dict(classes=clf.classes_.tolist(),bias=clf.intercept_.round(5).tolist(),weights=weights),ensure_ascii=False,separators=(",",":")).encode()
Path("routine-ja.json").write_bytes(raw)
print("MODEL",len(raw),hashlib.sha256(raw).hexdigest())
print("CLI_TRAIN_OK",len(rows),len(weights))
