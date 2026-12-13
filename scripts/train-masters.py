"""Colab CPU. Input accepted.json from export-master-data.mjs, standard lab skeleton only."""
import hashlib
import json
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from threadpoolctl import threadpool_limits

source = json.loads(Path("accepted.json").read_text(encoding="utf8"))
phrases = {
    "R01": "やっほー|やっほ|遠くの友達に挨拶|遠くから手を振る|高く手を振る|遠くの人に手を振って|元気よく大きく手を振る",
    "R06": "またね|また会おう|名残惜しく手を振る|名残惜しそうに手を振って|別れ際にもう一度手を振る|最後にもう一度バイバイ",
    "R11": "一度うなずく|軽く相づち|一度だけ相づち|小さく頷く|軽くうなずいて|一回だけうなずいて|軽い相槌",
    "R12": "わかる|強く共感する|深く共感|二度うなずく|二回うなずいて|うんうんと頷く|大きく二度頷く",
    "R51": "フリーズ|通信が止まったふり|手を振る途中で固まる|回線が固まったふり|手を振りながらフリーズ|通信が途切れた真似",
    "R52": "二度見|思わず二度見する|横を二度見る|びっくりして二度見|二度見して|驚いて見直す|思わず振り向き直す",
    "A22": "縦ノリ|縦のり|ライブで縦ノリ|四拍で弾む|膝で四拍刻む|全身で縦にノる|ライブで力強く弾む",
    "A71": "ステップダンス|ステップタッチ|左右にステップ|左右に踏んで踊る|横にステップを踏む|左右に踏みながら踊る|左右にステップを踏んで踊る",
    "reject": "手を振る|踊る|二回転|嫌だ|歩く|そのまま|止める|お辞儀|世界|また今度|ジャンプ|拍手|前へ|ずっと|手を振らない|ダンス|横を向く|両手を振る|膝を曲げる|静止|回る|普通の挨拶|自由に|宇宙"
}
new = {k: v["phrases"] for k,v in source.items() if "phrases" in v}
if set(source) - set(new) != set(phrases) - {"reject"}:
    raise ValueError("Review the approved labels")
# One periodic cubic B-spline regression per class. Each control coefficient is
# fit to several observations. Reserve odd observations for interpolation QA.
def design(u, count):
    v = u * count
    k = np.floor(v).astype(int)
    s = (v - k)[:, None]
    weights = np.hstack(((1-s)**3, 4-6*s*s+3*s**3, 1+3*s+3*s*s-3*s**3, s**3))/6
    x = np.zeros((len(u), count))
    x[np.arange(len(u))[:, None], (k[:, None]+np.arange(-1, 3)) % count] = weights
    return x

tracks = {}
with threadpool_limits(limits=1):
    for label, spec in source.items():
        y = np.array(spec["rows"])
        if y.shape != (round(spec["duration"]*120), 28) or not np.isfinite(y).all():
            raise ValueError(label)
        count = min(len(y)//3, max(48, round(spec["duration"]*24)))
        # Increase knot density only around takes that need it. Compare the
        # training samples here. Odd frames remain unseen until the QA pass.
        sizes = [count]
        if label in new:
            sizes = sorted(set([max(24, round(spec["duration"]*12)), count,
                                round(spec["duration"]*40), len(y)//2]))
        for count in sizes:
            x = design(np.arange(len(y))/len(y), count)
            a = x[::2]
            w = np.linalg.solve(a.T @ a, a.T @ y[::2])
            q = np.rint(w*1e6).astype(int)
            if np.abs(a @ (q/1e6)-y[::2]).max() < 0.00003:
                break
        err = np.abs((x[1::2] @ (q/1e6))-y[1::2])
        wrist = np.linalg.norm(err[:, [13,14,15,21,22,23]].reshape(-1,3), axis=1)*1000
        print("TEST", label, len(err), "hand_mm_mean_p95_max", *np.round([wrist.mean(),np.percentile(wrist,95),wrist.max()],5))
        tracks[label] = dict(digest=spec["digest"], count=count,
            channels=[int(c[0]) if np.ptp(c)==0 else c.tolist() for c in q.T])
    texts = {}
    for label, group in phrases.items():
        for phrase in group.split("|"):
            for prefix in ["","その場で","ちょっと","自然に","今すぐ","元気に"]:
                for suffix in ["","お願い","してほしい","感じで","みたいな動き","をお願いします"]:
                    texts[prefix+phrase+suffix] = label
    vec = CountVectorizer(analyzer="char", ngram_range=(1,3), binary=True, min_df=6)
    X = vec.fit_transform(texts)
    clf = LogisticRegression(C=4, max_iter=500).fit(X, list(texts.values()))
    weights = {k: np.rint(c*1000).astype(int).tolist() for k,c in zip(vec.get_feature_names_out(),clf.coef_.T) if max(abs(c))>.12}
    lang = dict(classes=clf.classes_.tolist(), bias=clf.intercept_.round(5).tolist(), weights=weights)
    # Short Japanese scene prompts use a separate softmax, so new ambiguous
    # greetings do not change the previous compound-request recognizer.
    requests = {}
    for label, group in {**new, "reject": [t for g in phrases.values() for t in g.split("|")]}.items():
        for phrase in group:
            for prefix in ["", "ちょっと", "その場で"]:
                for suffix in ["", "してほしい", "お願い", "みたいな感じ"]:
                    requests[prefix+phrase+suffix] = label
    vec = CountVectorizer(analyzer="char", ngram_range=(1,3), binary=True, min_df=5)
    X = vec.fit_transform(requests)
    clf = LogisticRegression(C=6, max_iter=240, tol=0.0002).fit(X, list(requests.values()))
    weights = {k: np.rint(c*1000).astype(int).tolist() for k,c in zip(vec.get_feature_names_out(),clf.coef_.T) if max(abs(c))>.14}
    scenes = dict(classes=clf.classes_.tolist(), bias=clf.intercept_.round(5).tolist(), weights=weights)
    print("SCENES", len(new), len(requests))
raw = json.dumps(dict(tracks=tracks, lang=lang, scenes=scenes), ensure_ascii=False, separators=(",",":"), allow_nan=False).encode()
Path("masters-v1.json").write_bytes(raw)
print("MODEL",len(raw),hashlib.sha256(raw).hexdigest())
print("FIT_OK",len(tracks),sum(len(r["rows"])//2 for r in source.values()),len(texts))
