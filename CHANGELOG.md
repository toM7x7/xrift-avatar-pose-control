# Changelog

## Motion Note の場面別の演技（2026-12-27）

- 気持ち、左右、一歩、間を場面ごとに編集できる。走りからハイタッチなど具体的な動作とも組み合わせられる。
- 学習済みの小型分類器と支持脚の補正を端末内で実行する。共有 URL と VRMA 保存に反映する。
- [評価と制約](docs/experiments/nuance-2026-12-27.md) ・ [再現手順](research/nuance/README.md)

## Motion Noteの全身動作（2026-12-13）

地団駄、ジャンプ、崩れ落ち、仰向け、土下座、激しいダンスと最大6場面の編集を追加。[撮影・定量評価と学習](docs/experiments/fullbody-2026-12-13.md)

## Motion Noteのサーバー演出（2026-12-13）

CloudflareのLLMとColabの小型分類器を組み合わせ、3場面までの演出、場面別の調整と見せ場移動に対応。端末LLMの取得を廃止。[検証と上限](docs/experiments/server-motion-2026-12-13.md)

## Motion Noteの反応と端末AI（2026-12-13）

短い感嘆や曖昧な依頼に候補を提示する。任意でブラウザ内のQwenから場面に合うお手本を選べる。[動作条件と検証](docs/experiments/site-interpreter-2026-12-13.md)

## 反応と演技のお手本第2回 — 2026-12-13

- [人型の写真と定量監査](docs/experiments/masters-round2-2026-12-13.md)で採用110本。土下座3種、片脚の動作、ダンス、ヘンテコ系などをColabで学習。
- Motion Noteで「おはよう」や「クラゲみたいにゆらゆら」から動きと調整欄を提案。お手本の絞り込みと、再生・一時停止の図形アイコンを追加。

## お手本からの学習 — 2026-12-13

- [12本の制作・監査とColab学習](docs/experiments/masters-2026-12-13.md)。採用8本を Motion Note、MCP、VRMA書き出しに追加。二度見、フリーズ、ステップダンスなどを速度別に再生。

## 動作の組み合わせ — 2026-12-13

- [同時動作と最大3場面の連続動作](docs/experiments/routine-2026-12-13.md)を、Motion Note と MCP で場面ごとに調整し、1本のVRMAに保存。

## 両手の押し出し・連弾・雲乗り — 2026-12-13

- [3動作の軌道と日本語をColabで学習](docs/experiments/item-gestures-2026-12-13.md)。Motion Note と MCP で振り幅、速さ、連弾を始める手を指定し、VRMAに保存できる。
- 体形と左右の順を含む36通りを検査。手首と足首の角度を調整し、自由入力の回帰用に75文を保存した。

## XRift の自作アイテムを教材にした5動作 — 2026-12-13

- [体操ステージと指先の大玉](docs/experiments/item-motions-2026-12-13.md)から伸び、腕振りと屈伸、側屈、前屈、大玉上げの時間変化を学習。Motion Note と MCP で振り幅と速さを調整して VRMA に書き出せる。
- Motion Note に日本語の言い換えを判別する小型モデルを追加。自作骨格で45通りの動きを検査し、実アバターの写真を見て前屈と大玉上げの腕の向きを修正した。

## Motion Note の自由入力 — 2026-12-12

- 文字があれば生成ボタンを押せるように変更。変換中や見本の作成中も入力を保持し、作れない動きは理由と選べる部分を表示する。
- [Colabで追加学習した6種類の雰囲気](docs/experiments/free-input-2026-12-12.md)から編集できる案を提案する。

## Motion Note の時系列モデル — 2026-12-12

- [Colabで学習した4拍の動き](docs/experiments/trajectory-colab-2026-12-12.md)を自由合成とダンスで使用。腕・肩・胸・頭の軌道と重心移動の緩急が変わる。WebとMCPの自由合成に「動き方」を追加。

## Motion Note の日本語からの自由合成 — 2026-12-12

- Colabで学習した日本語モデルをブラウザとMCPへ組み込み。腕・顔・腰・テンポを組み合わせてVRMAを生成し、動きに合わせて編集欄を切り替える。
- ダンス、上下と左右の揺れ、膝をついた土下座を追加。[評価と制約](docs/experiments/free-motion-colab-2026-12-12.md)

## Motion Note のポーズ比較 — 2026-12-12

手振り・お辞儀・案内・歓迎・バンザイをWebとMCPに追加。Webに見せ場での停止、撮影方向、PNG保存を追加。[検査と既知の課題](docs/experiments/social-poses-2026-12-12.md)

## Text to Motion と二連屈伸 — 2026-12-12

[日本語入力と連打](docs/experiments/ttm-2026-12-12.md)を追加。ブラウザとCLIで検査・生成を共有。

## 日常のしゃがみ待機と歩き — 2026-12-12

日常のしゃがみ待機と歩きの候補、停止の比較、歩行の検査と `npm run pose` を追加。立ち待機の配布候補は維持。[入口](docs/START.md)・[記録](docs/experiments/crouch-2026-12-12.md)

## 立ち待機の VRMA（腕を少し開いた版）と待機ループの仕組み — 2026-12-07

XRift 本体の待機モーション（`/animations/standing_idle.vrma`）と差し替えられる立ち待機を、ポーズラボの解き方で一から作った。

- `exports/vrma/standing_idle.vrma`（214 KB、VRMC_vrm_animation 1.0、52骨、30fps・8秒ループ）と説明 `exports/vrma/README.md`。上腕は鉛直から約14°（本体は約8°）、肘11〜12°、手のひらを腿へ向けて指を軽く曲げる、膝5〜7°、2呼吸と体重の一往復。頭は正面のまま。
- `src/authoring/idle.mjs`：`sampleIdle`・`idleWeights`・`idleKeys`・`idleLoopErrors`・`breathCurve`・`mergeKey`（部分キーを基本のキーに重ねる）。
- `scripts/bake-idle-vrma.mjs`（`npm run bake:idle`）・`scripts/check-idle-vrma.mjs`（`check:idle`、three-vrm-animation で読み戻して 0.13 mm、体型6種で足のずれ0）・`scripts/review-idle.mjs`（`review:idle`、3体格 20/20）。
- 比較ページ `idle.html`（同じ VRM を2体並べて2つの .vrma を再生）と撮影 `scripts/idle-capture.mjs`。devDependency に `@pixiv/three-vrm-animation` 3.5.5。
- `.gitignore` は `exports/vrma/*.vrma` だけ例外（自作の書き出し）。本体の .vrma の写しは `local-assets/`。
- skill に 11章（待機ループを VRMA に焼く）、仕組みに 9章。N02 1.0.0 と既存のクリップは変更なし。テスト210件。

## 手ごとの時計で動く動作（hand tracks）と連弾の掌底連打 — 2026-12-05

items/ki-volley（左右交互に気弾を連射するアイテム）を作って見つけた改良を持ち帰った。

- `src/authoring/tracks.mjs`：左右の手が別々の時計で打って戻る動作（`clip.tracks`）。`sampleTracks`／`hitHand`／`finaleAt`／`startTracks`／`scriptedTracks`、包絡 `strikeEnvelope`（smoothstep で出る→留まる→間隔に合わせて戻る）・`finaleEnvelope`。胴は左右の差で混ぜ、両手が同時に出たら `both` のキーへ寄せる。各打撃は打った時の間隔を持つ。反動は手の目標も一緒に運ぶ。
- 検査：`evaluateTimeline` を公開（自前の混ぜ方も同じ基準で検査できる。当てないコマは `null`）。`evaluateTracks`。どの検査にも `maxSpeedStep`（最速の関節の角速度が1コマで増えた量＝速度の段差）を足し、`quality.jointSpeedStepDegPerS` を書けば判定になる（既定は判定なし、既存のクリップの点数は不変）。
- 片手の目標に `anchor`（`pelvis`／`chest`／`shoulders`）と `unit:"arm"`。指定しなければ今までどおり足元基準。
- 手ごとの時計のクリップは、関節空間の計画を 休み→左→右→両手→締め の順で解く。
- 題材 `specs/volley.v1.json` と `scripts/review-tracks.mjs`（`npm run review:volley`）：自作骨格3体格 × 拍どおり・連打・ずれ で 22/22（60fps・240Hz）。
- skill に 10章（手ごとの時計）と、形の知識（手のひら前・指上の構えは肩の高さで前腕を立てる、中心へ寄せた手の指は前腕の延長へ、片手の目標は足元基準、cubic-out を使わない）を追加。
- 持ち帰ったが入れていないもの：指を前腕の延長へ寄せる自動の指定（`fingers:"followForearm"` 案）、Pose Studio に「届きの余裕（肘の曲がり）」を出すこと。
- N02 1.0.0・charge-wave（22/22）・pump-gun は変更なし。テスト203件。

## 手順：公式の仕様を先に確かめる — 2026-11-12

- `.claude/skills/authored-pose/SKILL.md` の冒頭に「最初に：公式の今の仕様を確かめる」を追加。版を比べる→変更を読む→頼っている前提を書き出して確かめる→記録する、の4手順と、頼っている前提の表（公式の約束か、どこで確かめるか）。8章・終わりの条件・AGENTS.md からも参照する。
- きっかけ：`@xrift/world-components` 0.64.0（2026-11-11）の掴み方の変更で、渡し済みのアイテムが作り直しなしに実機で壊れた。このライブラリは本体から貸し出されるので、公式の変更はアップロード済みのアイテムにもそのまま届く。
- コードの変更なし。

## 実行時の無駄を減らす（結果は変えない） — 2026-11-11

- `src/world.mjs`：解いている間、腰の下のワールド行列は読むときに必要な分だけ作り直す（three は読むたびに親をルートまで、`updateWorldMatrix(true,true)` で部分木を全部作り直していた）。ソルバーの中のスキン更新は解き終わりに1回。
- 腕の解法（`arm.mjs`）は候補ごとの確保なし。`captureBones(skeleton, reuse)` で控えを使い回し、`roleOf` は名前ごとの答えを保持。ドライバーは同じ骨格を二重に更新しない。
- `scripts/bench-pose.mjs`（`--root` で別のチェックアウトも計測）、`tests/world-reads.test.mjs`（全モードで three そのままの読み取りとビット一致）、`tests/snapshots.test.mjs`。
- 自作骨格で N02 2.6〜4.8 倍速、作り込み・持ち物 1.7〜2.0 倍速で確保は約 1/4、探索 約10倍速。旧エンジンと 21 シナリオ × 120 フレームでビット一致、N02 再現・パターン再現・動作の評価の数値は不変。N02 1.0.0 の profile・タグは変更なし。テスト195件。

## 持ち物を持つ動作（上半身だけ・両手を持ち物へ）とポンプ式の玩具 — 2026-11-10

- `applyAuthoredPose` に `lowerBody:'host'`：骨盤と脚はホストの歩行のまま、背骨・鎖骨・腕・指だけを当てる。既定の全身の解き方は変更なし。`bodyScale(rig)`（体の単位）を公開。
- `src/authoring/prop.mjs`：持ち物を体の座標に置き、持ち物のソケット（位置・指と手のひらの向き・動く向き・回る角度・握りの上での滑り）から両手の目標を作る `placeProp`／`socketTarget`／`sampleHeld`／`applyHeld`／`propWorld`。相ごとの振り付けは曲線（`heldParams`・`timelineParams`）。体ごとの調整 `holdFit`（持ち物を縮める→胸を回す→胸へ寄せる）。自分の目で見るときの高い構え（`high`）。
- `evaluateHeld`（`evaluateAction` とループを共有）と品質の項目 `propShortfallMm`。`scripts/review-held.mjs`・`scripts/fit-hold.mjs`、`npm run review:pump-gun`／`fit:pump-gun`／`review:compat:pump-gun`。
- `scripts/review-compat.mjs`：持ち物のクリップにも対応。`--json` を付けないとスペックの指定が無視されて常に charge-wave を検査していたのを修正。
- 題材 `specs/pump-gun.v1.json`（構える・ポンプを引く・連射・フタを開けて足す）：自作骨格 17/17・17/17・16/17、互換 21/21、実VRM3体＋木製人形で全相の手の未達 0.00mm。[実験記録](docs/experiments/pump-gun-2026-11-10.md)。
- N02 1.0.0・charge-wave（22/22）・既存プリセットは変更なし。テスト187件。

## 腕の可動域（肩の回旋・手首）と放ちの手 — 2026-11-06

- 腕の解き方に肩の回旋（上腕のねじれ、外旋90°・内旋75°）の範囲を追加（`humeralRotation`、`ARM_LIMITS.externalRotation/internalRotation`）。これまで肩はどれだけねじっても罰が無く、放ちの下の手で右肘が体の内側・上を向く（±180°で人には不可能）解や、ほぼ伸びた腕を上腕ごと回して前腕で打ち消す「絞った雑巾」の腕が選ばれていた。
- 手首が届かない向きを求められたら、手首をねじらず範囲の端まで曲げて手の向きの方を譲る（`clampWrist`、既定オン）。譲った角度は `wristLimitedDeg`。
- `flower` に `lowerOpen`（下の手の開き）。下の手は手のひらを前上・指を前下へ。指を真下・手のひらを前は、どの肘でも人の範囲では作れない（前腕を150°以上回すか、肘を体の内側へ上げるしかない）。charge-wave は放ち 30°/62°、追い 36°/60°。
- 肘の当たり：服を含む皮膚から2cmまでのめり込みは軽い罰、それより深い分は上限付き。パーカーの裾に1cm触れないために腕全体をねじる解が選ばれていた。
- 関節空間の計画：2度通るキー（ready）は最初に単独で解いた解を使う（放ちから引きずった戻りの解ではなく）。キー間の遷移中は計画の肘の向きに強く従う（1コマで追いつく跳びの防止）。
- 品質：`externalRotationDeg`・`internalRotationDeg`・`wristLimitedDeg` を追加。手の向きの誤差から手首の範囲で譲った分を除く。`fastPhases` で `swivelJumpDeg` も相ごとに指定可（charge-wave の thrust は70°）。0のねじれが n/a になる集計の不具合を修正。
- 診断：`scripts/arm-anatomy.mjs`（骨から実測した手首のねじれ・前腕の回内外・上腕のねじれ・手首角）、`scripts/hand-closeup.mjs`（両手の拡大4面）、Pose Studio の `__studio.applyKey`・`traceKey`・`framesBetween`。
- N02 1.0.0・既存プリセット・`inspectHumanoidRigs`／`selectRiderRig` は変更なし。

## 構えの磨き込みと骨格の互換 — 2026-11-05 午後

- `selectActorRig`（`./xrift`）：立ったままの動作用にアバターを探す入口。名前の表→読めなければ名前の流派＋骨格の形の推定。読めないときは理由・全ボーン名を返す。Blender式の名前（`upper_armL`）のアバターで構えが出なかった問題の修正。
- `createDetailedPoseFixture(options)`（命名7流派＋名前なし・部位の欠け・ねじれ骨・-Z向き・骨軸の回転、既定は従来と同じ体）、`npm run review:compat`（21変種）、Pose Studioの「骨の読み取り」と`__studio.plan()`、`studio-capture --read`。
- charge-wave：深い溜め（骨盤−38°・胸−68°）、`flower`の放ち（胸の高さで腕を伸ばす）、前足への踏み込みと後ろ足の母趾球の回転。自作骨格は全体格18/18。
- 解き方：両手の組の寄せをまっすぐに、手の基準点の混ぜ（`pointMix`）、反動の立ち上がり、`weightOut`の数値指定、キーの計画を動作順に引き継ぐ、かかとを上げた後ろ足の`pivot`、つま先の骨が無い体の足の滑りを母趾球で測る。
- 作り方の手順をスキルに：`.claude/skills/authored-pose/SKILL.md`。
- N02 1.0.0・既存プリセット・`inspectHumanoidRigs`／`selectRiderRig`は変更なし。

## 全身の動作（authored actions）と charge-wave — 2026-11-05

- `src/authoring/`：体の意図で書くキー（骨盤・背骨の配分・鎖骨・足・両手の組・指）、肘の回り込みを探す腕IK（手首・前腕の可動域、皮膚の当たり、連続性）、地面に固定する足と骨盤の自動上下、両手の接触を保つ寄せ、指の曲げと開き。
- タイムライン：中間キー、片足ずつの踏み替えと体重移動、円柱座標の手の移動、キー間の関節空間の計画、反動と震え。
- 品質：全フレーム検査（`evaluateAction`）、両手の組の向きのフィット（`fitPairAxes`）、`npm run review:charge-wave`／`fit:charge-wave`。
- 詳細な自作骨格（指・鎖骨・上胸・つま先）、Pose Studio（`/studio.html`）、`scripts/studio-capture.mjs`。
- `attachPoseDriver`の`preset:'authored'`。既存のプリセット・N02 1.0.0は変更なし。

## 骨格の役割推定 — 2026-11-05

- `resolveRoles`（名前の流派の表＋骨格の形、three 非依存）、`inferHumanoidBones`／`inferHumanoidRigs`（three の骨格から `prepareHumanoidRig` 用の明示の役割表）、`selectRiderRigWithInference`（`./xrift`、名前で読めないときだけ座席近くを推定）を追加。
- 名前と形の食い違い・左右不明・検査不合格は当てずに理由を返す。合成骨格・fixture・ローカル実VRM3体で検証。
- 呼んだときだけ動く入口で、`inspectHumanoidRigs`／`selectRiderRig`・N02 1.0.0 の profile・タグ・採用再現は不変（replay の数値一致を確認）。

## MITライセンス — 2026-11-05

- 所有者の選定により`LICENSE`（MIT、Copyright (c) 2026 toM7x7）を追加し、package.jsonのlicenseをUNLICENSEDからMITへ変更。
- `private: true`はnpm公開を防ぐため維持。N02 profile・タグ・挙動の変更はない。

## 多姿勢の探索候補 — 2026-10-25

- 手元VRMの比較画面`patterns.html`、7系統・18候補と通常324／境界込み540条件を追加。
- 腰支持の椅子座り・またがり・横座りを実装。頭Qと骨長を保ち、足・手・運ぶ側の手の未達を分けて計測。
- 親palette欠落時の伏せ姿勢のworld/local誤復元を修正。顔・指・衣服・scaleを保持。
- 実験画面は変形後のskin範囲から構図を決め、skinの古い描画範囲による消失を避ける。
- 私有素材不要の972条件・23,328フレーム再現と、実VRMの二段階SIM／独立目視／匿名集計を追加。

候補は未採用。N02通常飛行1.0.0のprofile・タグを維持し、採用再現の数値一致を確認。npm／XRiftへの配布を意味しない。

## N02 normal flight profile 1.0.0 — 2026-10-25

ユーザーが採用した、傾く筋斗雲と胸腰脚の通常飛行を再現基準として固定。

- 推力・上下動・pitch/bank、支持面の足裏IK、頭の入力世界向き保持を結合。
- 機械可読profileを正本にし、デモの設定と14秒コースを共有。
- 自作骨格・固定dtで校正から解除まで回すCPU replayと判定条件を追加。
- 完成した筋斗雲モデルのスレッドへ渡す仕様・接続境界・引継ぎ文を追加。
- N02/U02の段階的な実験、private VRMを除外した証拠、既存回帰を同梱。

採用範囲はローカル通常飛行。実XRift・Quest・他者同期・回転点加速度・全身接触物理・宙返り・背面の完成を示す版ではない。packageはprivate / UNLICENSEDを維持。
