"""Small Japanese paraphrase model for the five sampled item motions."""
import hashlib
import json
from pathlib import Path
from random import Random
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from threadpoolctl import threadpool_limits

phrases = {
    "stretch": "朝の伸び|伸びをする|ぐっと背伸び|上へ伸びる|両手を上に伸ばす|両腕を頭上に伸ばす|両腕を真上に伸ばして|頭の上に両手を伸ばして|背筋を伸ばして|両手を高く伸ばして|全身を縦に伸ばす|両手で上にぐーっと伸びて|ばんざいするように伸びる|伸びの体操|背伸びをする|天井に向かって腕を伸ばす|両腕をぐーっと上に伸ばして",
    "sidebend": "横に倒して|体を横へ傾ける|上体を左右に傾けて|左右に倒す|体側を伸ばす|横に曲げる|わき腹を伸ばす|わきばらをのばす|横のストレッチ|脇腹をのばして|横に体を倒して|右に左に傾く|左右に体を傾けて|側屈運動|側屈する|上半身を左右に倒す",
    "swing": "腕振りと膝の曲げ伸ばし|腕を振りつつひざを曲げて|膝を曲げて腕を振って|屈伸しながら両腕を振って|両手をぶんぶん振って膝を曲げる|腕を振る体操|腕を振って屈伸|膝を使う腕振り|腕をぶんぶん振る体操|膝を曲げたり伸ばしたりしながら腕を振る|腕とひざの運動|腕を振って膝も使って|腕を振りながら膝を伸ばして",
    "fold": "前屈する|立位で前屈|立ったまま前屈|上体を前に倒す|上半身を前へ倒す|足元へ体を倒して|腰から前に折り曲げる|前に体を倒す|体を前に曲げて|前かがみの体操|膝を伸ばして前にかがむ|前に屈むストレッチ|立ったまま前にかがんで|腰を前へ曲げて|前屈の運動",
    "hoist": "大玉を掲げて|巨大な球をかかげる|両手でボールを上げて|大玉を頭上へ|ボールを頭上に持ち上げて|でっかいボールを持ち上げる|大きい玉を両手で持ち上げる|大玉を持ち上げて|ボールを高く上げて|玉を上に持ち上げる|大きな球を掲げる|ボールを頭の上に掲げて|玉を持ち上げて|ボールを持ち上げる",
    "reject": "ボールを投げる|球を落とす|手を振る|前屈しない|シュート|座る|おじぎ|立つ|おはよう|ダンス|何もしない|右腕を伸ばす|片手でつかむ|腕を横へ|寝転ぶ|前転|飛び上がる|踊って|ボール遊び|腕を上げて|万歳|左右に揺れる|学校の体育|体操って何|だれが作ったの|側転|もも上げ|ジャンプ|屈伸|運動会の話"
}
rng = Random(1213)
prefixes = "||その場で|立ったまま|朝の|元気に|ちょっと|ゆっくり|大きく|軽く|左右に|ストレッチで|運動会みたいに|ラジオ体操の|準備運動の|起きぬけに|体操みたいに|試しに|思いっきり".split("|")
suffixes = "||感じで|みたいな動き|ください|ってできるかな|お願いします|してほしい|みて|ような体操|よ|みたいなやつ|感じでお願い|ようなポーズ|動きがいい|ようにして".split("|")
rows = {}
for name, forms in phrases.items():
    for phrase in forms.split("|"):
        for _ in range(30):
            rows[rng.choice(prefixes)+phrase+rng.choice(suffixes)] = name
vec = CountVectorizer(analyzer="char", ngram_range=(1, 3), binary=True, min_df=8)
x = vec.fit_transform(rows)
with threadpool_limits(limits=1):
    clf = LogisticRegression(C=2, max_iter=300).fit(x, list(rows.values()))
weights = {k:np.rint(row*1000).astype(int).tolist() for k,row in zip(vec.get_feature_names_out(),clf.coef_.T) if np.max(abs(row)) >= .10}
model = dict(classes=clf.classes_.tolist(), bias=clf.intercept_.round(5).tolist(), weights=weights)
raw = json.dumps(model,ensure_ascii=False,separators=(",",":")).encode()
Path("motion-item-ja-v1.json").write_bytes(raw)
print("MODEL",len(raw),hashlib.sha256(raw).hexdigest())
print("CLI_TRAIN_OK",len(rows),len(weights))
