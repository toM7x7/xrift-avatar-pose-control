"""Colab CPU. Train from authored Japanese/pose pairs only, no user data or VRMs."""
import hashlib, json, random, re, time, unicodedata
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from threadpoolctl import threadpool_limits

start=time.monotonic()
rng=random.Random(112612)
model={"version":2,"heads":{}}
norm=lambda s:re.sub(r"[\s、。,.！!？?]","",unicodedata.normalize("NFKC",s))
def pick(text):return rng.choice(text.split('|'))
def sample(rows,phrase,target):
    key=norm(phrase)
    if key in rows:assert target==rows[key],key
    rows[key]=target

# A small shared PC/phone format. Coefficients are quantized after fitting.
def fit(rows,fields,regression=False):
    vec=CountVectorizer(analyzer="char",ngram_range=(1,3),binary=True,min_df=3,lowercase=False)
    X=vec.fit_transform(rows)
    vocab=vec.get_feature_names_out()
    for field in fields:
        y=[v.get(field,'-') for v in rows.values()]
        if regression:
            clf=Ridge(alpha=3,solver='lsqr',tol=1e-6).fit(X,y)
            classes=[]
            w,b=clf.coef_[None,:],np.array([clf.intercept_])
        else:
            clf=LogisticRegression(C=2,max_iter=300,random_state=42).fit(X,y)
            classes=clf.classes_.tolist()
            w,b=clf.coef_,clf.intercept_
            if len(w)==1:
                w=np.vstack([np.zeros_like(w),w])
                b=np.array([0,b[0]])
        idx=np.flatnonzero(abs(w).max(axis=0)>(.075 if not regression else .12))
        model["heads"][field]=dict(classes=classes,bias=b.round(4).tolist(),
            weights={vocab[i]:np.rint(1000*w[:,i]).astype(int).tolist() for i in idx})

verbs={
 'dance':'ダンス|踊る|音楽に合わせて踊って|踊って|踊りたい|ビートに乗って|ダンスして|ノリノリで踊る|曲に乗って踊る|踊ってみて|体でリズムを取る|上下左右に動く|上下左右|縦横にノる|腰を振って踊る|リズムに乗る|ダンサブルな感じ|踊りを見せて|おどって|踊らせて|リズムにのって|上下左右に揺れて|ダンスを見せて',
 'vertical':'縦揺れ|体を上下に揺らす|上下に動く|縦にノって|上下に揺れて|上下運動|上下に動かして|上下に|膝でリズムを取って|腰を上げ下げ|上下に弾んで|縦に揺らして|縦ノリ|上下|体を縦にゆらす|その場でバウンド|膝を使って弾む|縦に弾んで',
 'lateral':'横揺れ|体を左右に揺らす|左右に動いて|横にユラユラ|左右にゆらゆら|左右に揺れて|左右に|左右に体重移動|右左に動く|左右に振って|腰を横に振る|左右|右へ左へ揺らす|横に揺れる|左右へスイング|左右にスウェー|横ノリ|右と左に揺れて|右に左に体重を移して',
 'dogeza':'土下座|土下座して|ひざまずいて謝る|膝をついて謝って|地面にひれ伏す|床に両手をついて謝る|正座してお辞儀|土下座をお願い|どげざ|ひれ伏して|額を床につけて謝罪|膝をついて頭を下げて|地面に頭をつけて謝る|平伏する|正座で礼をして|床に額をつける|地面に両手をつく土下座',
 'wave':'バイバイ|手を振って|手をふる|手を振ってお別れ|振ってあいさつ|手を振る|ばいばいして|手を振ってみて|手を振って挨拶|手をフリフリ|手を振ってほしい|手を振りたい|お別れの手振り',
 'bow':'お辞儀|おじぎして|礼をする|一礼|頭を下げて|お辞儀する|お辞儀で挨拶|立ったままお辞儀|頭を下げて挨拶|礼をして|おじぎをお願い',
 'present':'案内して|こちらですと案内|紹介して|手のひらで示す|方向を示して|ゲストを紹介|手で案内|こちらへどうぞ|ご案内|手のひらを上にして案内',
 'welcome':'歓迎して|お出迎え|迎えて|両手で歓迎|腕を開いて迎える|両腕を広げて迎えて|みんなを迎える|出迎えて|歓迎のポーズ',
 'cheer':'万歳|ばんざいして|バンザイ|両手を上げて喜ぶ|両腕を上げて喜んで|喜びの万歳|バンザイして喜ぶ|両手をあげて歓喜',
 'reject':'立って|しゃがむ|連打|歩いて|忍び足|しゃがみ移動|ジャンプ|拍手|スクワット|立ち待機|歩く|走って|座って|前転|バク転|挨拶|伏せる|立ち姿|歩きたい|手をつないで|抱きしめて|キメポーズ|回って|寝そべる|歌う|屈伸|しゃがむのをやめて|走りながら踊る|土下座はしない|踊らない|踊らず止まる|両手を振る|礼をしてから手を振る'
}
params={
 'pace':{'slow':'ゆっくり|のんびり|ゆったりと|スローで|遅めに|じっくり|ゆるいテンポで|テンポは遅く|ゆるやかに|ゆっくりと','fast':'速く|早く|素早く|テンポよく|すばやく|高速で|速めに|スピーディーに|テンポを上げて|きびきび|ハイテンポで|急いで'},
 'intensity':{'soft':'小さく|控えめに|少しだけ|小さめに|ほんのり|かすかに|軽めに|弱く|ちょっとだけ|振り幅を抑えて','strong':'激しく|大きく|全力で|ダイナミックに|めっちゃ激しく|思いっきり|豪快に|大きめに|派手に|力強く|強めで|振り幅を大きく|ガンガン'},
 'depth':{'high':'浅く|軽く|浅めに|ちょっとだけ|小さく|控えめに|軽めに|少し','low':'深く|深々と|深めに|思いきり深く|しっかり|深く深く|丁寧に深く|ふかぶかと'},
 'side':{'left':'左手で|左で|左側の手で|左の手で|左腕で','right':'右手で|右で|右側の手で|右の手で|右腕で'},
 'height':{'high':'高く|高めに|高い位置で|手を高くして|手の位置を高く','low':'低く|低めに|低い位置で|手を低くして|手の位置を低く'},
 'width':{'wide':'大きく|広めに|大きめに|腕を広く|腕の幅を広く|ワイドに|思いっきり','narrow':'小さく|狭めに|腕を狭く|小さめに|控えめに|コンパクトに'},
 'arms':{'open':'腕を広げて|両腕を開いて|両腕を横に広げて|腕を横に開いて|手を広げて|両手を広げて|腕を広げながら'}
}
# Round two includes idioms, subtle intensity changes and negative examples.
verbs['dance']+='|全身でノリノリ|曲に合わせて踊って|ビートを刻む|踊り出す|音に合わせてグルーヴ|ダンスを踊る|踊ってる感じ|踊らせたい'
verbs['vertical']+='|縦に揺れて|上に下に動かす|膝を使って縦に乗る|腰の上下動|縦にノる|縦に弾んで|カクカク上下|腰を上下させる'
verbs['lateral']+='|横に体重を移して|左右にゆれる|体を右へ左へ|横にスイング|振り子みたいに揺れる|左右にゆらして|左右にノる'
verbs['dogeza']+='|ひざをつき深謝する|床に頭をつける|膝をつき頭を垂れる|どげざで謝る|両膝をついておじぎ'
verbs['reject']+='|椅子に座る|おどらない|逆立ち|高速スピン|踊りをやめて|ダンスをやめて|腰を左右に揺らさない|歩きながら踊る|二人組で踊る|寝転がる|床に寝る|腕立て伏せ'
params['intensity']['soft']+='|小刻みに|ちょこっと|微かに|ごく小さく|こぢんまり|軽く|ちっちゃく'
params['intensity']['strong']+='|かなり大きく|めちゃくちゃ|体いっぱいに|大胆に|オーバーに|激しめに|思い切り|振り切るくらい'
params['pace']['fast']+='|速いテンポで|テンポ速めで|早いテンポで|テンポを速く|かなり速めに'
params['pace']['slow']+='|ゆっくりめで|遅いテンポで|ゆったり|まったりと|時間をかけて|時間を掛けて|ゆるやかに|ゆるゆると'
verbs['wave']+='|さよならの合図|別れの挨拶に手を振る|手をふってお見送り|お見送りでバイバイ|手でお別れのあいさつ'
verbs['dogeza']+='|正座で謝罪する|正座からお詫び|膝をついておわび|平身低頭で謝罪|両膝を地面につけて深謝する'
verbs['bow']+='|会釈|立った姿勢で礼をする|軽いおじぎ|頭を下げて礼をする'
fields={'wave':['pace','side'],'present':['side','height'],'bow':['pace','depth'],'dogeza':['pace','depth'],
        'welcome':['width'],'cheer':['width'],'reject':[]}
for name in ['dance','lateral','vertical']:fields[name]=['pace','intensity','arms']
sentences={}
for motion,v in verbs.items():
    for i in range(3500 if len(fields[motion])==3 else 1700):
        verb=pick(v)
        y={'motion':motion}
        parts=[verb]
        for field in fields[motion]:
            if rng.random()<.56:
                val=rng.choice(list(params[field]))
                y[field]=val
                parts.append(pick(params[field][val]))
        rng.shuffle(parts)
        if motion=='wave' and 'side' in y and rng.random()<.45:
            parts=['左手を' if y['side']=='left' else '右手を',pick('振って|振る|ふって|振って挨拶')]
            if 'pace' in y:parts.insert(1,pick(params['pace'][y['pace']]))
        sample(sentences,pick('||その場で|アバターに|もう少し|いい感じで|みんなに|写真用に|お願い|ちょっと')+''.join(parts)+pick('||ほしい|感じにして|くれる|ください|ほしいな|みたいな感じ|お願い|してみて|できますか'),y)

# Fit component models on independent text fragments. Targets are continuous
# motion controls, so combinations of hands, gaze, axis and tempo are not IDs.
parts={}
for arm,phrases in {
 'up':'上げて|高く上げる|頭の上に|真上に伸ばす|天井に向けて|上にあげて|掲げる|あげたまま|空に伸ばして|上に伸ばしたまま|挙げる|高く掲げて|上に|万歳みたいに上げて|頭より高く|真上|空へ|高く上に|頭上に突き出す|上を指すように伸ばす',
 'down':'下ろして|下げる|垂らす|おろしたまま|まっすぐ下に|だらんと垂らして|下げたまま|下に伸ばして|体の横に下ろす',
 'open':'横に|横に伸ばして|横に広げて|開いたまま|外に開いて|広げながら|真横に出して|横へ伸ばす|横に開く|広げる|横に出す|水平に広げる|横に張って|横へ|両脇に広げる|水平に横へ|真横',
 'front':'前へ|前に|前に伸ばして|前に出して|正面に伸ばしたまま|前へ突き出す|まっすぐ前に|前に差し出して|前方へ伸ばす',
 'reject':'振って|回して|組んで|振る|たたいて|叩く|合わせて|顔に当てて|握る|振りながら|腰に|後ろへ|ピース|しまう|耳に当てる|胸に|腰に当てて|交互に動かす'
}.items():
    for i in range(1200):
        sample(parts,pick('||を|は|だけ|の方を')+pick(phrases)+pick('||まま|おいて|みて|ほしい|ください|ながら|キープ|そのまま|固定'),{'arm':arm})
# Learn graded movement/tempo instead of mapping any adjective to one constant.
power={14:'ごくわずかに|かすかに|ほんのり|ほんの少し',28:'少しだけ|ちょっとだけ|小刻みに|ちょこっと',42:'控えめに|軽く|小さめに|小さく|弱く|ソフトに',56:'ほどほどに|自然に|そこそこ',68:'普通に|ふつうに|標準で|いつも通り',79:'大きめに|強めに|力強く|大きく',90:'激しく|ダイナミックに|派手に|豪快に|勢いよく',100:'思いっきり|全力で|最大限に|めちゃくちゃ激しく|めちゃ激しく|ガンガン'}
tempo={75:'かなりゆっくり|とても遅く|スローモーションで',83:'ゆっくり|のんびり|ゆったりと|スローで|じっくり',94:'遅めに|ゆるめに|少しゆっくり',108:'いつもの速さで|普通のテンポで',121:'少し速く|速めに|テンポよく',135:'速く|素早く|早く|きびきびと|テンポを上げて',150:'高速で|超高速|めちゃ速く|ハイテンポで|猛スピードで'}
power[14]+='|ほんのちょっと|微かに|かすかに揺れるくらい'
power[42]+='|小さな振りで|軽めに|ちっちゃく'
power[90]+='|激しめで|大胆に|オーバーに|強めの動きで'
power[100]+='|目いっぱい|思い切り|体いっぱいに'
tempo[83]+='|ゆったり|遅いテンポで|まったりと'
tempo[135]+='|速いテンポで|テンポを速く|かなり速めに|早いテンポで'
power[28]+='|ちょっぴり|細かく|細かい|少なめで|狭い範囲で|小幅に|少しだけ'
power[42]+='|浅く|ひかえめに|ゆるく|小ぶりに|こまかく'
power[90]+='|深く|力いっぱい|目立つくらい|ダイナミックな|めいっぱい|大振りに'
tempo[83]+='|時間をかけて|ゆるやかに|ゆっくりした速さで|遅いリズムで'
tempo[135]+='|速いリズムで|速いスピードで|速い拍子で|早いリズムで|スピード感を出して'
continuous={}
for i in range(17500):
    a,b=rng.choice(list(power)),rng.choice(list(tempo))
    bits=[pick(verbs[rng.choice(['dance','lateral','vertical'])])]
    if rng.random()<.68:bits.append(pick(power[a]))
    else:a=68
    if rng.random()<.69:bits.append(pick(tempo[b]))
    else:b=108
    rng.shuffle(bits)
    sample(continuous,pick('||音楽に合わせて|全身で|その場で|両腕を前に伸ばして|右手を上げたまま|顔を左に|左腕は真横に|両手を上げて')+''.join(bits)+pick('||ほしい|みたいな感じ|お願い|ください|顔は右|腰を揺らして'),{'power':a,'tempo':b})
# Include conversation, fragmentary poses and tempo-only qualifiers without
# changing the earlier draws. Keep "少し速く" distinct from "少し揺れて".
for arm,phrases in {
 'up':'上|上で|上げた状態で|上にピンと|頭上|真上にぴんと|ぐっと上げて|空高く|上にして|上向きに',
 'down':'下|下で|下にして|下向きに|真下に|おろして|力を抜いて下ろす|真下|低く垂らす',
 'open':'横|横で|横向きに|横にして|サイドに伸ばす|真横に広げて|横にぴんと',
 'front':'前|前で|前にして|正面|まっすぐ前|前方|前にぐっと|正面に出したまま',
 'reject':'腰|胸|背中|頭に触れる|後ろ|上から下へ|上げ下げ|左右に振る|肘を曲げる|大きく回す'
}.items():
    for i in range(550):
        sample(parts,pick('||を|は|だけ|の方は')+pick(phrases)+pick('||ね|にして|でお願い|固定で|キープで|という感じ|お願いします'),{'arm':arm})
power[28]+='|少し|ちょっと|ちょい|やや小さく|わずかに|うっすら|小幅で'
power[42]+='|控えめ|小さい動きで|軽い感じで|小さめ|小さな動きで|小さく小さく'
power[79]+='|大きめ|大きい動きで|ワイドに|大きな動きで'
power[90]+='|派手な感じで|激しい感じで|強く|力強い感じで|大胆な動きで'
tempo[83]+='|スローテンポで|スローな感じで|スローに|スローな速さで|ゆったりめ|ゆっくりめ|ゆっくりのテンポで|のんびりと'
tempo[94]+='|ちょっと遅く|ちょいゆっくり|テンポを落として|遅めのテンポで'
tempo[121]+='|少し速め|ちょい速く|ちょっと速く|速めのテンポで'
tempo[135]+='|スピーディに|速い感じで|速いテンポ|速いテンポにして|テンポアップして'
for i in range(9500):
    a,b=rng.choice(list(power)),rng.choice(list(tempo))
    bits=[pick('上下にノって|左右に揺らして|上下に揺らして|縦に動いて|腰を振って|揺れる感じ|腰を動かして|踊って|踊ろう|リズムをとって|ダンス|腰を左右に振る|腰を上下させる|横揺れで|縦ノリで|体重を移して')]
    if rng.random()<.75:bits.append(pick(power[a]))
    else:a=68
    if rng.random()<.75:bits.append(pick(tempo[b]))
    else:b=108
    rng.shuffle(bits)
    sample(continuous,pick('||あのさ|ちょいお願い|両手は前で|腕を上にして|腰を|顔は正面で|右腕を下げて|曲に合わせて|腰だけ')+''.join(bits)+pick('||ね|ってできる？|お願いします|にしてよ|やってみたい|ほしいです|くださいね'),{'power':a,'tempo':b})
for motion,phrases in {
 'wave':'バイバーイ|ばいばーい|バイバ～イ|手を振って見送る|さよならして|手を振っておくれ|バイバイするよ|またねって手を振る',
 'dogeza':'土下座する|土下座しよう|ひれ伏す|床にひざをついて謝罪|土下座しちゃう|ひざをついて謝って|地面に額をつける|どげざしたい',
 'present':'道を示す|先を案内する|あちらですと示す|場所を案内|方向を案内|道案内する',
 'bow':'ぺこっとする|会釈する|お辞儀しよう|立礼する|おじぎする|一礼する'
}.items():
    for i in range(950):
        y={'motion':motion}
        bits=[pick(phrases)]
        for field in fields[motion]:
            if rng.random()<.6:
                val=rng.choice(list(params[field]))
                y[field]=val
                bits.insert(0,pick(params[field][val]))
        sample(sentences,pick('||最後は|撮影用に|ちょっと|気持ちを込めて|失敗したから|せっかくだから|挨拶で|こんな場面なら')+''.join(bits)+pick('||ね|感じで|ポーズ|ってできる？|のはどう|お願いします|みたいなやつ'),y)
with threadpool_limits(limits=1):
    fit(sentences,['motion'])
    for field in params:
        fit({s:y for s,y in sentences.items() if field in fields[y['motion']]},[field])
    fit(parts,['arm'])
    fit(continuous,['power','tempo'],True)
model['rows']=[len(sentences),len(parts),len(continuous)]
raw=json.dumps(model,separators=(',',':'),ensure_ascii=False,sort_keys=True).encode()
Path('motion-note-ja-v2.json').write_bytes(raw)
print('MODEL',len(raw),hashlib.sha256(raw).hexdigest())
print('CLI_TRAIN_OK',model['rows'],len(model['heads']),round(time.monotonic()-start,2))
# Compare held-out prompts outside the training process using normalized hashes.
if __name__=='__main__' and Path('save-digests').exists():
    Path('training.hashes').write_text(''.join(hashlib.sha256(s.encode()).hexdigest()+'\n' for s in set(sentences)|set(parts)|set(continuous)))
