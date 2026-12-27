# ポーズラボの入口

**日本語から演技を作る**　[気持ちと足運びの実験](experiments/nuance-2026-12-27.md) ・ [学習の再現](../research/nuance/README.md)。具体的な動作は `service/nuance-sequence.mjs`、感情と文脈は `service/nuance-director.mjs`、一人で演じる案は `service/story-reaction.mjs`、足運びは `src/authoring/nuance.mjs`、走りとハイタッチは `src/authoring/encounter.mjs`。

[Motion Note を開く](https://tom7x7.github.io/xrift-avatar-pose-control/) ・ [参照画と制作指示の前半](concepts/2026-12-19/prompts.md) ・ [続きの参照画](concepts/2026-12-20/prompts.md)

## 動きを作って撮影し、Colabで学習した記録

- [文章の読み取りを学習なしで直す：初見の文での成績と、つなぎ目の直し](experiments/reading-2026-12-22.md)
- [喜び直す、空中で時間を止める、初見の文で判定を比べる](experiments/pulse-2026-12-21.md)
- [空中を走る、二重跳び、手足の回転を区別する](experiments/stride-2026-12-20.md) ・ [操り人形、撮影、宙づりと脱力](experiments/strings-2026-12-20.md)
- [ボールの投げ方と着地](experiments/court-2026-12-20.md) ・ [逆立ちと逆さまの浮遊](experiments/invert-2026-12-20.md) ・ [よろけて踏みとどまる](experiments/balance-2026-12-20.md)

- [バイオリン・指揮・客席の反応と日本語の学習](experiments/music-2026-12-20.md)
- [拳をついて着地、片膝の演技とVRM別補正](experiments/hero-2026-12-20.md) ・ [ワルツの前進・後退と二人の手の位置](experiments/waltz-2026-12-20.md)
- [空中の拍手・回し蹴りと、演じる側の判別](experiments/sky-2026-12-20.md) ・ [空中技の参照画](concepts/2026-12-20/prompts.md)
- [水平飛行・空中回避・宇宙で平泳ぎと、体型に応じた土下座](experiments/flight-2026-12-20.md)
- [尻もち・ノック・手助け・拒否・後悔](experiments/character-2026-12-19.md) ・ [頭上の障害物](experiments/contact-2026-12-19.md) ・ [飛べない時の身ぶり](experiments/mime-2026-12-19.md)
- [主語とオチ、相談で動作を変える](experiments/scene-links-2026-12-19.md) ・ [防御、羽ばたき、発射](experiments/wing-2026-12-19.md)
- [浮遊中の動作と結末を指定した3案](experiments/hover-2026-12-19.md) ・ [空中技、飛び蹴り、着地と拍手](experiments/aerial-2026-12-19.md)

[共通制作プロンプト](director-brief.md) ・ [演出家AIのColab学習、別の結末と初見試験](experiments/director-training-2026-12-15.md)

[Motion Note の端末内生成、2つのローカルLLMと演技の監査](experiments/orchestration-2026-12-15.md)

[SprongMotion-14M と日本語の演技提案、Colab学習と実測結果](experiments/sprong-2026-12-15.md)

[シンプルモードの演技案・部分編集・日本語モデルのColab学習と初見監査](experiments/imagination-2026-12-14.md)

[シンプルモードの初稿と相談・Colabでの比較・写真と定量評価](experiments/consult-2026-12-14.md)

[Motion Noteの端末内生成・演出と批評の再学習・初見評価](experiments/local-generation-2026-12-14.md)

[演出AI・批評AIと初稿比較、教材の採否](experiments/critic-2026-12-14.md)

[NeonとOpusによる監査・生成処理と配信サイズ](experiments/pipeline-2026-12-14.md)

[状況と結末から演技をつなぐ・Colab学習と初見評価](experiments/stories-2026-12-14.md)

[全身動作6種・場面の連結とColabでの軌道学習](experiments/fullbody-2026-12-13.md)

[Motion Noteのサーバー推論・Colab補助・費用と検証](experiments/server-motion-2026-12-13.md)

[サイト単体の日本語入力と端末AIの検証](experiments/site-interpreter-2026-12-13.md)

[現在の110本と保留・未制作の一覧](experiments/masters-round2-2026-12-13.md) ｜ [初回12本の採否・学習・再現](experiments/masters-2026-12-13.md) ｜ [お手本候補180案と制作・監査の手順](plans/motion-library-120.md)

[日本語で同時・連続動作を作る](experiments/routine-2026-12-13.md)

Node 22以上。初回は `npm ci`。画面は `npm run dev`（通常5228、別ポートなら末尾に `-- --port 5231`）。手元のVRMは画面で選ぶ。

| 目的 | 最初の実行 | 画面・入力 |
|---|---|---|
| XRift向けVRMA制作 | `npm run dev` | [Motion Note](http://127.0.0.1:5228/service/)・[企画とMCP](plans/xrift-ttm.md) |
| 自由入力とサイト内AI | `node --test tests/language-v2.test.mjs` | [Colabの実行と評価](experiments/free-motion-colab-2026-12-12.md)・[公開版](https://tom7x7.github.io/xrift-avatar-pose-control/) |
| 雰囲気の提案・入力のやり直し | `node --test tests/mood.test.mjs tests/request-options.test.mjs` | [生成ボタンと学習結果](experiments/free-input-2026-12-12.md) |
| ダンスの時系列モデル | `node --test tests/trajectory.test.mjs` | [Colabでの運動学習・軌道評価](experiments/trajectory-colab-2026-12-12.md) |
| 体操と大玉上げ | `node scripts/review-item-motions.mjs` | [アイテムを使った学習と検査](experiments/item-motions-2026-12-13.md) |
| 両手の押し出し・連弾・雲乗り | `node --test tests/item-japanese.test.mjs` | [3動作の追加学習と日本語の評価](experiments/item-gestures-2026-12-13.md) |
| 動作ごとの数値・写真・画面検査 | `npm run review:gallery` | [14種類と自由合成](experiments/free-motion-colab-2026-12-12.md)・[撮影手順](experiments/social-poses-2026-12-12.md) |
| 日本語から調整値を提案 | `node --test tests/colab-parameters.test.mjs` | [学習結果と再現手順](experiments/motion-parameters-colab.md)・[Colabノート](plans/motion-note-parameters-v1.ipynb) |
| 日本語で生成・連打 | `npm run -s ttm -- "ゆっくり3回屈伸" --json` | [画面](http://127.0.0.1:5228/idle.html?preset=ttm)・[日本語入力と連打の実験](experiments/ttm-2026-12-12.md) |
| しゃがみ待機と歩き | `npm run pose -- crouch` | [比較](http://127.0.0.1:5228/idle.html?preset=crouch)・[待機](../specs/crouch-idle.v1.json)・[歩き](../specs/crouch-walk.v1.json) |
| 立ち待機 | `npm run pose -- standing` | [比較](http://127.0.0.1:5228/idle.html)・[配布候補](../exports/vrma/README.md) |
| キーと時間で動作を作る | `npm run review:charge-wave` | [Studio](http://127.0.0.1:5228/studio.html)・[仕様](specs/AUTHORED_ACTIONS_V1.md) |
| 採用済みの通常飛行を再現 | `npm run replay:n02` | [デモ](http://127.0.0.1:5228/)・[基準](specs/N02_NORMAL_FLIGHT_V1.md) |
| 他の乗り姿勢を比較 | `npm run replay:patterns` | [比較](http://127.0.0.1:5228/patterns.html)・[条件](experiments/pose-patterns-2026-10-25.md) |

### ループを直す

1. `npm run -s pose -- crouch --json` で要約を取得。自作骨格の判定。失敗は終了値1、警告は0。詳細は該当する `review`（関節と時刻）か `detail`（読み戻しと体型差）だけを開く。
2. 共通の姿勢は両方の `keys.base`、呼吸は待機の部分キー、歩きは `idle.engine`（`src/body` の計算）の `set` で調整し、姿勢のキーは持たない。再実行で `artifacts/` に出力。配布物は変更しない。
3. 比較ページを再読み込み。左は待機、右は歩き。着地・足運びの4時点で止め、正面と横から指・袖・膝を見る。「止まる / 歩く」はラボ内の0.3秒補間。既定の立ち比較の左側は手元に公式ファイルが必要。
4. [実験結果と残件](experiments/crouch-2026-12-12.md)を参照。品質を確かめる時は `npm run verify` と `npm run replay:n02`。履歴は [STATUS](STATUS.md)、引き継ぎは [NEXT_THREAD](NEXT_THREAD.md)、乗り姿勢の検証は [EXPERIMENTS](EXPERIMENTS.md)。

[構成とサービス化の案](plans/pose-lab-service.md)・[ライセンス](../LICENSE)
