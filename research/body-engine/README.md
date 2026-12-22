# 身体運動エンジンの試作

足跡と重心を先に決め、関節の角度を最後に解く動きの生成器と、出来た動きを骨だけから調べる監査です。
設計とロードマップは [docs/plans/body-engine.md](../../docs/plans/body-engine.md)、計測と講評の記録は [docs/experiments/body-engine-2026-12-22.md](../../docs/experiments/body-engine-2026-12-22.md) にあります。

計算の本体は [src/body](../../src/body/gait.mjs) にあり、Motion Note のしゃがみ歩き（[specs/crouch-walk.v1.json](../../specs/crouch-walk.v1.json)）が使っています。2026-12-22 に公開ページへ反映しました。XRift アイテムには反映していません。学習はしていません。

## 見る

リポジトリの一番上で実行します。

```powershell
node research/body-engine/scripts/bundle.mjs
```

`artifacts/body-engine/body-engine.html` ができます。1 つのファイルで完結しているので、ダブルクリックで開きます。
動きを選ぶ、つまみを動かす、前の版のしゃがみ歩きと並べる、監査の結果を見る、手元の VRM に着せる、VRMA を保存する、までできます。VRM はブラウザーの中だけで読み、外へ送りません。

## 調べる

```powershell
node --test tests/body-audit.test.mjs tests/body-engine.test.mjs tests/engine-clip.test.mjs
```

| したいこと | コマンド（`research/body-engine` で実行） |
| --- | --- |
| 手元の VRMA を監査する | `node scripts/audit-all.mjs ファイル.vrma 速さ` |
| つまみの両端を調べる | `node scripts/audit-knobs.mjs walk`（動きの名前は `src/body/moves.mjs`） |
| 手元の VRM 3 体で全部の動きを調べる | `node scripts/audit-bodies.mjs human neo cat` |
| 歩き方を骨盤・背骨・膝・腕の順に読む | `node scripts/clinic.mjs` |
| 歩きを公開データと比べる | `node scripts/score.mjs` |
| 出来た VRMA を着せて写真を撮る | `node scripts/sheet.mjs 出力.jpg '{"file":"ファイル.vrma","speed":2,"n":8}' human side,front` |
| 1 周期を並べた写真を撮る | `node scripts/sheet.mjs 出力.jpg '{"style":"sneak","n":10}' clay side,front` |
| 比較動画を書き出す | `node scripts/film.mjs film.mp4 2 60` |

写真と動画の道具は、手元の Chrome と ffmpeg を使います。場所が違うときは環境変数 `CHROME_PATH` と `FFMPEG` で指定します。出力は `artifacts/`（Git の管理外）に入ります。

## 中身

| 場所 | 役割 |
| --- | --- |
| `src/body/gait.mjs` | 歩く・しゃがんで走る・忍び足。足跡 → 足の裏の圧力 → 重心 → 骨盤 → 脚 → 上半身の順に解く |
| `src/body/stand.mjs` | その場の演技。手を振る、跳ぶ |
| `src/body/styles.mjs`・`wave.mjs` | 動きごとの数値。ここだけ変えれば別の人になる |
| `src/body/moves.mjs` | 画面に出すつまみと、動かしてよい範囲 |
| `src/body/audit.mjs` | 監査 9 項目と「約束」 |
| `src/body/vrma.mjs` | VRMA の書き出しと読み込み、別の体に着せる計算 |
| `src/body/measure.mjs` | 歩き方の計測と所見 |
| `src/authoring/engine-clip.mjs` | `idle.engine` を持つ仕様を、1 本の VRMA にするための窓口 |
| `data/` | 歩行の公開データ（[出典と使い方](data/README.md)） |
| `viewer/` | 画面、写真、動画 |

## 使えないこと

- 脚がとても短い体（脚 10 cm）では、歩く・走る・跳ぶが監査に落ちます。
- 滞空のある走り、階段、坂、歩き出し、止まる、曲がる動きはありません。
- 重心は、体の重さを部位ごとの標準的な割合で置いた推定です。筋肉の力や実際の床反力は測れません。
