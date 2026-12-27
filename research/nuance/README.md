# 気持ちから動作へ

Motion Note で「そっと覗いてからびっくり」を試すと、場面を選んで反応・左右・足の運び・身振り・余韻・速さを直せる。公開版では入力と個人の VRM を外部へ送らない。学習用に利用者の入力を集める機能は設けていない。

## 言葉の学習

- `scenes.txt` に各クラス36組、`contrast.txt` に12組。1組は4例で、類似した内容を同じ検証分割に置く。好奇心、驚き、安堵、喜び、照れ、決意、落胆、自慢と、これらに当てはめない例。すべて制作側で書いた文。
- `service/nuance-features.mjs` が文字列の揺れ、1〜4文字の特徴、意味の近い表現を数値にする。追加教材ありの版では出来事と結果の組み合わせも入力する。単語だけの一致と、同じ単語を含む二つの手掛かりを区別する。
- 数値部分と学習コードだけを `train.py` に書き出す。学習先は NumPy を使える CPU でよい。辞書、判定用の文、VRM、写真は渡さない。学習に使った組と同じ組で検証しない。6分割の結果は設定の選択にも使っている。
- 学習のたびに空の作業先を使う。下の `pack` は候補ファイルまで作る。既存の組み込みモデルを上書きするのは再検査を経て採用した後。

```sh
node scripts/nuance-data.mjs prepare artifacts/nuance/train --contrast
# 作成した train.py を作業先で実行して、そのフォルダーに nuance-export.json を置く
node scripts/nuance-data.mjs pack artifacts/nuance/train --contrast
```

軽い比較版は両方のコマンドから `--contrast` を外す。生成した `model.json` は重みを符号付き8ビット、特徴ごとの係数を符号なし16ビットで格納する。格納時に学習スクリプトと特徴の SHA-256 を照合する。単語の番号を決めた辞書の順番を変えない。

## 身体の学習

`scripts/nuance-approved.json` は、今回の初期の補正を外した段階で写真と運動検査を通した基準データ。各 VRMA を再生成してハッシュを照合し、片脚支持を含む18本から864時点の特徴量を取り出す。時間を変更した出荷版から再学習用データを逆算しない。教師値は、剛体の質量配分から推定した重心投影と支持足の長軸との横方向のずれ。圧センサー、実測の床反力、人の診断データは含まない。

```sh
node scripts/export-stance.mjs artifacts/nuance/stance
# 同様に train.py から stance-export.json を作る
node scripts/export-stance.mjs artifacts/nuance/stance --pack
node scripts/compare-stance.mjs --test base untrained offset deployed
```

左右を支持脚の向きにそろえた18個の特徴で線形回帰する。反応を1種類ずつ抜いた8分割で正則化を選ぶ。適用量は横方向26mmを漸近上限とし、手の目標位置にも反映する。足の接地点は動かさない。別の体型の重心そのものを推定するモデルではない。

## 検査の入口

```sh
node --test tests/nuance.test.mjs tests/encounter.test.mjs tests/scene-sketch.test.mjs
node scripts/audit-nuance.mjs --hz=240 --tag=reference
node scripts/audit-nuance.mjs --full --tag=matrix
node scripts/audit-nuance-links.mjs --tag=links
node scripts/audit-nuance-links.mjs --edges --tag=edges
node scripts/audit-nuance-links.mjs --separate --tag=separate
node scripts/check-nuance-combinations.mjs
node scripts/audit-encounter.mjs reference
npm run build:service
node scripts/serve-local-motion.mjs --check
```

単体とつなぎの検査は `--part=1/4` などで分割可能。全件を見るには 1〜4 を実行する。1,296通りは8反応、3通りの足、速さ・身振り・余韻各3段階、左右2方向の積。測定対象と合否基準の詳細は [実験記録](../../docs/experiments/nuance-2026-12-27.md) にまとめた。

質問の解釈を再検査する場合は `peek|状況|何かの気配がする` のように、反応キー・文の種類・質問を縦棒で区切り、1行1件の UTF-8 ファイルにする。比較元は同じ依存ライブラリが使える、変更前のソースのディレクトリ。第三者のテスト用ファイルと生成結果はローカルに置く。

```sh
node scripts/judge-nuance.mjs <questions> <summary.json> <baseline>
node scripts/render-nuance.mjs <summary.json> blind
# 修正後に採点し直した複数組の代替案もまとめて試す
node scripts/audit-proposals.mjs <proposal-audit.json> <summary1.json> <summary2.json>
```

第一候補と別案の指標は末尾のラベルを採点する近似。動作の滑らかさと、見る人に気持ちが伝わるかは別途、実際の保存ファイルと画面で評価する。記録を読んで調整した問題は、以後は回帰確認用に限る。
