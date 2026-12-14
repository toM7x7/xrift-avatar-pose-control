"""Small Japanese request and edit router. No account data or VRM inputs."""
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
import numpy as np, json, unicodedata

phrases={
'jump':'ジャンプ 垂直跳び 高く飛ぶ 真上に跳ぶ ジャンプしたい 跳び上がる 上に飛んで 跳躍 跳んで 両足で跳ぶ ぴょん ピョン ピョンピョン ぴょんと飛び上がる ぴょーん 弾んで着地 空中に飛び上がる 飛び跳ねる その場で跳ねる ジャンプして着地 跳びはねて 縄跳びのように跳ねる',
'release':'波動拳 はどうけん ハドウケン 波動けん 波動を放つ 波動を飛ばす 両手からビーム エネルギーを溜めて放つ 気をためて撃つ 気を集めて放て 気を放出 魔法を両手で放つ 両手を腰に構えて一気に前へ 体をひねって両手を押し出す 掌から光線 手のひらから衝撃波 エネルギー弾を放つ 気功波 掌から魔法を出す 気を練って放つ',
'approach':'歩きながら手を振る 友達が手を振って駆け寄る 手を振りながら近づく 手を振りながら来る 仲間が元気に手を振って来た 走りながら手を振って挨拶 バイバイしながら歩く 駆け寄って笑顔で手を振る 手を振って走ってきた こっちに向かって手をふってる 親友がやっほーと駆けてきた 手をふりながら走る 手を振りつつ向かってくる 手を振って寄ってくる こちらへ小走りでやって来て挨拶 足踏みしつつ手を振る',
'higher':'もっと高く 高さを上げて 空に届くくらい さらに上まで 高さを増して もっと高く跳びたい 高くして 天井に届くほど 全力で跳んで 高さが足りない 大ジャンプに',
'lower':'低めに 小さく跳ねる そんなに高くなくていい 控えめに跳ぶ 高さを抑えて 軽く弾むくらい 低くして 高さを下げたい 高すぎる',
'longer':'ためを長く しっかり溜める 溜めを延ばして 構えを長くして チャージを長く パワーをじっくり蓄える ためる時間を増やす もっとためて もっと溜める 放つまで少し待つ じっくり構える 溜めが足りない',
'shorter':'すぐ放つ 溜めを短く ためを減らして さっと放つ チャージを短縮 溜めすぎ 構えを短く 一瞬で出す ためが長すぎる',
'reverse':'反対の手にして 逆の手で 左右入れ替え 左右反転 逆向き 反対側から もう片方の手 逆サイドに 反転して',
'reply':'迎える人 迎える側 相手を迎えて 自分が振り返す方 受ける側 手を振り返して こちらが返事をする 待っている方 自分が待っている側',
'visit':'来る人にして 近づく側 やって来る人にして 駆け寄る方 来た人の役 こちらに向かってくる方',
'reject':'手を振る おはよう 元気ですか 歩く 友達 親友 右手を上げる バイバイ 普通に挨拶 笑顔で挨拶 ジャンプを禁止 ジャンプしない ジャンプの説明 波動の意味 天気は 翻訳する 走る しゃがむ ダンス 腕を上げて お辞儀する 両手を上げる 両手を前に突き出す 立つ びっくり 大きくする そのまま 手を前に ください ありがとう もうちょっと もっと 一回だけ もう一度'
}
samples=[]
for label,items in phrases.items():
 for item in items.split():
  for suffix in ['','！','をお願い','にしてください','みたいな動き']:
   samples.append((unicodedata.normalize('NFKC',item+suffix),label))
vec=CountVectorizer(analyzer='char',ngram_range=(1,3),binary=True,lowercase=False)
X=vec.fit_transform([s for s,y in samples])
model=LogisticRegression(C=5,max_iter=300,class_weight='balanced').fit(X,[y for s,y in samples])
weights=np.rint(model.coef_.T*1000).astype(int)
data=dict(classes=model.classes_.tolist(),bias=model.intercept_.round(5).tolist(),weights={g:v.tolist() for g,v in zip(vec.get_feature_names_out(),weights)})
print(len(samples)//5,len(samples),len(weights))
with open('consult.json','w',encoding='utf8') as f:
 json.dump(data,f,ensure_ascii=False,separators=(',',':'))
