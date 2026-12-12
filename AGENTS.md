# xrift-avatar-pose-control

- 最初に docs/START.md で対象を選び、該当する仕様と実験記録を読む。README は全体像、docs/STATUS.md・docs/NEXT_THREAD.md は履歴、docs/EXPERIMENTS.md は乗り姿勢の検証時に参照。待機と歩きは npm run -s pose -- crouch --json（立ちは standing）で要約を見て、必要な詳細だけを読む。
- N02の採用基準はdocs/specs/N02_NORMAL_FLIGHT_V1.mdとspecs/n02-normal-flight.v1.json。設定と14秒コースは共有profileを参照する。挙動を変える時はprofile版・再現結果・前後差分を更新する。
- 全身の動作（構える・溜める・放つ等のキーとタイムライン）を作る・直す・アイテムへ渡すときは`.claude/skills/authored-pose/SKILL.md`の手順に従う。
- XRiftの上で動かすもの（アイテムへ渡す動作、乗り姿勢、持ち物、カメラに関わるもの）は、作り始める前に公式（`@xrift/world-components`のGrabbable・Seat・Vehicle・useViewpoint）の今の仕様を確かめる。手順は同じSKILL.mdの「最初に：公式の今の仕様を確かめる」。この仕組みは公式の約束ではなく本体のふるまいに乗っており、公式が変わるとビルドは通ったまま実機で壊れる。
- 他姿勢の探索はdocs/experiments/pose-patterns-2026-10-25.mdとsrc/pose-patterns.mjs。候補の数値passを見た目や実機の採用へ読み替えない。screen・continuous・自作骨格・実VRM・目視の件数を分け、stressに含まれるstandardを重複加算しない。
- このリポジトリ内だけを編集し、元のプロペラ実験や公開XRiftアイテムへの反映は別の依頼として扱う。
- 私有VRM・認証情報・配布権限が不明な素材はコミットしない。VRMはデモのローカルファイル選択から読み込む。
- 自作骨格のテスト、ローカル実VRM、PC実XRift、Quest、他者視点を区別して結果を書く。
- カメラや入力の所有権を奪わない。XRiftのアバター本体取得APIが存在すると仮定しない。
- 変更後はnpm run verify。見え方を変えたらローカルデモを撮影して確認。
- Motion Note の動作を作る・直すたびに[比較手順](docs/experiments/social-poses-2026-12-12.md)を実施。調整の両端と途中を含めて数値を測り、許可済みVRMで正面・斜め・横の写真を見比べ、欠点と修正前後を記録。日本語に合う調整欄・再生・保存もPC幅とスマホ幅で操作確認する。写真はローカルだけに残す。
- サイト内AIの学習は[Colabの実行・評価手順](docs/experiments/free-motion-colab-2026-12-12.md)を参照。初見の自由入力と、修正に使った文の再検査を区別する。モデルの重みは全文を開かず、検査ログで結果を見る。
- 実験ごとに入力条件・前後の計測・判断・未確認事項をdocsへ残す。
- ライセンスはMIT（LICENSE、Copyright (c) 2026 toM7x7。2026-11-05に所有者が選定）。依存パッケージは各ライセンスに従う。package.jsonのprivate:trueはnpm公開を防ぐためで、ライセンスとは別。私有VRM・私有画像はライセンスの対象外で、引き続きコミットしない。
