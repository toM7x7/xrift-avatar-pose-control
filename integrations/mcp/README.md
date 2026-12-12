# Motion Note の任意MCP連携

Web単独でVRMAを作成・保存できる。外部AIから使う場合は Node.js 22 以上でリポジトリ直下から `npm ci`、`npm ci --prefix integrations/mcp`、`npm run dev` を実行し、[接続設定例](../../docs/plans/xrift-ttm.md) の絶対パスと `MOTION_NOTE_URL` を手元に合わせる。開発サーバーは `http://127.0.0.1:5228/service/`、環境変数省略時は単体配信用の `http://127.0.0.1:5234/`。

日本語で始める場合は `motion_suggest({"text":"腕を横に広げて、のんびり浅めに3回スクワット"})` を呼ぶ。Webと共通のモデルが `{"motion":"bounce","arms":"open","pace":"slow","count":3,"depth":"high"}` を `draft` として提案する。ブラウザに保存した個人教材は参照しない。提案時点ではリンクの発行や品質検査は行わない。`requiresConfirmation` が示すとおり、利用者に設定を確認してから `draft` を `motion_preview` に渡す。

1. `motion_options({})` で対応する動作を確認。`motion_options({"motion":"bounce","count":1})` で1回の屈伸に使える調整項目を確認する。
2. `motion_preview({"motion":"bounce","count":3,"pace":"slow"})` で検査し、`preview` リンクと編集用の `draft` を受け取る。
3. `motion_adjust({"draft":{"motion":"bounce","count":3,"pace":"slow"},"changes":{"depth":"high","pace":null}})` で3回を維持し、浅くして速さを既定に戻す。次からも最新の `draft` を渡す。
4. リンクをブラウザで開いて確認し、VRMAを保存。VRMはWebで選ぶ。MCPはWebの起動、VRMの読み取り、ファイル保存、外部通信をしない。

立ち待機、しゃがみ待機、忍び足、屈伸に加えて、手振り、お辞儀、案内、歓迎、バンザイ、ダンス、上下の揺れ、左右の揺れ、土下座を選べる。左右は本人基準。手振りと案内は既定で右手を使う。

| 指示の例 | 対応する draft | 調整できる項目 |
|---|---|---|
| 激しく上下左右に踊って | `{"motion":"dance","intensity":"strong"}` | 振り幅・速さ・腕 |
| 腕を広げて速く上下に揺れて | `{"motion":"vertical","arms":"open","pace":"fast"}` | 振り幅・速さ・腕 |
| ゆっくり小さく左右に揺れて | `{"motion":"lateral","pace":"slow","intensity":"soft"}` | 振り幅・速さ・腕 |
| 頭に余裕をもって深くゆっくり土下座 | `{"motion":"dogeza","depth":"low","pace":"slow","headroom":"extra"}` | 深さ・速さ・頭の余裕 |
| ゆっくり背伸び | `{"motion":"stretch","pace":"slow"}` | 振り幅・速さ |
| 両腕を振りながら膝を曲げ伸ばし | `{"motion":"swing"}` | 振り幅・速さ |
| 軽く左右に脇腹を伸ばす | `{"motion":"sidebend","intensity":"soft"}` | 振り幅・速さ |
| 大きく前屈 | `{"motion":"fold","intensity":"strong"}` | 振り幅・速さ |
| 両手で大きな玉を頭の上に持ち上げる | `{"motion":"hoist"}` | 振り幅・速さ |
| 両手を前に押し出す | `{"motion":"push"}` | 振り幅・速さ |
| 右手から連弾 | `{"motion":"alternate","side":"right"}` | 振り幅・速さ・最初の手 |
| 雲乗り | `{"motion":"ride"}` | 振り幅・速さ |

大玉を掲げる動きは両手を使う。VRMAに玉のモデルは含まれない。

頭が大きいアバターには `headroom` を `"extra"` に指定し、横から見て床と頭の間隔を確認する。標準に戻すには `motion_adjust` の `changes` に `{"headroom":null}` を渡す。

振り幅と速さは独立している。例えば大きい動きのままテンポだけを落とすには、直前の `draft` に対して `motion_adjust` で `changes` に `{"pace":"slow"}` を指定する。

## 動きを組み合わせる

`motion_options({"motion":"compose"})` は7項目を返す。選択式は `options`、数値式は `min`、`max`、`step` で範囲を確認する。左右はアバター本人から見た向き。

| 項目 | 値 | 既定値 |
|---|---|---|
| 左右 `sway`、上下 `dip` | 0〜100の整数 | 0 |
| テンポ `bpm` | 75〜150の整数 | 108 |
| 動き方 `style` | `groove` リズム、`wave` 波、`robot` ロボット、`circle` 円 | `groove` |
| 左腕 `leftArm`、右腕 `rightArm` | 連動 `auto`、上 `up`、横 `open`、前 `front`、下 `down` | `auto` |
| 顔 `turn` | 右 −1、正面 0、左 1 | 0 |

動き方の指定は上体と `auto` の腕に反映される。「右手を上げたまま、左腕で円を描いて、腰を左右に揺らして」なら、左腕は `auto`、右腕は `up`、動き方は `circle`。波の動きには `{"motion":"compose","style":"wave","sway":60,"dip":40}` を使う。手を振る `{"motion":"wave"}` とは別の動作。

「合成 左右70 上下25 テンポ110 左腕前 右腕上 顔左」の設定は次の通り。

```json
{"motion":"compose","sway":70,"dip":25,"bpm":110,"leftArm":"front","rightArm":"up","turn":1}
```

動作や項目が未対応ならエラーを返す。屈伸を1回にすると既存のリズム指定は外れ、返り値の `changes` にも含まれる。単発にリズムを新たに指定することはできない。リンクに入るのは動作設定だけ。外部AIに送る指示自体は利用中のAIの取り扱いに従う。

`npm test --prefix integrations/mcp` で、公式SDKのテストクライアントからローカル標準入出力を確認する。
