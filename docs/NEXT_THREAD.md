# 次のスレッドへ

## Motion Note の次回　2026-12-27

[気持ちと足運びの実験](experiments/nuance-2026-12-27.md) と [学習の再現](../research/nuance/README.md) から始める。判断と身体の検査を別に記録する。設問5組は既に確認済み。次の初見評価は新しく独立した表現で行い、特にオチのある演技と、話し手と周りの人の動作を分ける課題を優先する。身体は逆斜めからの拳と顔、体型ごとの離地高、跳躍からの接地、裾と尻尾を確認する。実機 XRift と専門家の評価は未実施。

公開アプリには訓練用の文章、検査ログ、写真、私有 VRM を含めない。手元の比較映像は `artifacts/director-photos/motion-study-27.mp4`、写真は同じフォルダーの `nuance-review.html`。いずれもリポジトリ外の生成物。

## お手本の次回制作

[第2回の監査記録](experiments/masters-round2-2026-12-13.md)を先に読む。初回保留4本は今回採用。未制作17案、試作保留53本。座位・寝姿の支持点、着地、掌の接触、立位からの移行を分けて監査する。人型を基準に判定し、写真はローカルだけに残す。

## Motion Note の運動学習 — 2026-12-12

[運動の時系列モデル](experiments/trajectory-colab-2026-12-12.md)と[日本語の調整値モデル](experiments/free-motion-colab-2026-12-12.md)は別ファイル。新しい振付では手先だけでなく腰のタイミングと接地も測る。短い腕での円の見え方と、踏み替えのある動作が課題。

## Motion Note の自由入力 — 2026-12-12

[公開版](https://tom7x7.github.io/xrift-avatar-pose-control/)・[Colab学習と既知の制約](experiments/free-motion-colab-2026-12-12.md)。次の評価文は新規に作る。小柄な体型での腹と手の床抜け、両足固定に収まらない振付、実機再生が残る。

## Motion Note の9動作 — 2026-12-12

[比較手順](experiments/social-poses-2026-12-12.md)を毎回実施。短い腕の手振りとバンザイ、厚い服での手の重なり、固定速度の足滑りを引き続き評価する。

## Text to Motion と二連屈伸 — 2026-12-12

日本語の未対応指示を集め、連打のテンポと会話への戻りを評価する。[日本語入力と連打の実験](experiments/ttm-2026-12-12.md)

## 日常のしゃがみ待機と歩き — 2026-12-12

[入口](START.md)と[実験記録](experiments/crouch-2026-12-12.md)から。会話中の自然さを優先。次は太い服で斜めから奥の指が隠れる点と体格別の接地を確認する。停止の0.3秒は仮定。実XRift・Quest・他者視点・VRM 1.0は未確認。

## 2026-12-07：立ち待機の VRMA

[実験記録](experiments/standing-idle-2026-12-07.md)と[説明](../exports/vrma/README.md)から。`npm run check:idle` と `npm run review:idle` で数値を再現してから触る。spec を変えたら `npm run bake:idle`（テストが書き出し済みの .vrma と焼き直しのバイト一致を見る）。見た目は `idle.html`（`node scripts/idle-capture.mjs --vrm <手元VRM> ...`、撮影は非公開）。残り：本番（エモートとして入れて PC・VR・他者視点）、VRM 1.0 の実アバター、走り・しゃがみ・着席との切り替え、公式への渡し方。

## 2026-11-11：ソルバーを書く・直すときのワールド行列

ソルバーの中では three の `getWorldPosition`／`getWorldQuaternion`／`worldToLocal`／`localToWorld`／`updateWorldMatrix`／`skeleton.update()` を直接呼ばず、`src/world.mjs` の `worldPositionOf`／`worldQuaternionOf`／`intoLocal`／`intoWorld`／`settle`／`skinUpdate` を使い、公開する入口を `solving(rig, …)` で包む。骨の `matrixWorld` を直接読む three の機能（`applyBoneTransform` など）の前には `settleSolved()`。`tests/world-reads.test.mjs` のシナリオに新しいモードを足すと、three そのままの読み取りとのビット一致を確かめられる。[計測と改善の記録](experiments/engine-performance-2026-11-11.md)。

## 2026-11-10：持ち物を持つ動作（pump-gun）

[実験記録](experiments/pump-gun-2026-11-10.md)と[仕組み（7章）](specs/AUTHORED_ACTIONS_V1.md)から。`npm run review:pump-gun`（17/17・17/17・16/17）と `npm run review:compat:pump-gun`（21/21）で数値を再現してから触る。持つ位置を変えるときは `npm run fit:pump-gun -- --x a:b:step --y ... --z ...` で関節の余裕を見てから。見た目は items/shio-machinegun の検証ページ（`node scripts/pose-look.mjs [--vrm <手元VRM>]`、撮影は非公開）。残り：実XRift（一人称で自分の腕が見えるか、カメラモード、他者視点、Quest）、歩行中のホスト姿勢の上での揺れ、Pose Studio が持ち物のクリップを表示できない、大きい体の高い構えで下を見たときの尺屈。

## 2026-11-06：腕の可動域

腕を触る前に `node scripts/arm-anatomy.mjs --vrm <手元VRM> ...`（骨から実測）と `node scripts/hand-closeup.mjs` で今の腕を見る。解き方が報告する値（`requestedPronationDeg` など）だけでは、肩のねじれや当たり判定由来のねじれは見えない。残り：A02の比率推定の当たり・重心、実XRiftで他人から見た腕。

## 2026-11-05 午後：骨格の互換と構えの磨き込み

新しい動作を作るときは [.claude/skills/authored-pose/SKILL.md](../.claude/skills/authored-pose/SKILL.md) の順で。`npm run review:charge-wave`（18/18）と`npm run review:compat`（21/21）で数値を再現してから触る。残り：A02の推定の当たり・重心の扱い（スキンの重みが無い体の比率推定）、実XRiftでBlender式のアバターが本当に読めるか、他人の画面での再生。

## 2026-11-05：全身の動作（charge-wave）

[仕組み](specs/AUTHORED_ACTIONS_V1.md)と[実験記録](experiments/charge-wave-2026-11-05.md)から。`npm run review:charge-wave`で数値を再現し、Pose Studioで見た目を確かめてから触る。残りは構えに入る速さ（約2,000°/s）、押し出しの尺屈、A02（手足の重みなし）の扱い、実XRiftでの所有者の特定と他人への再生。

## 2026-11-05：骨格の役割推定

名前で読めない骨格は[役割推定の記録](experiments/role-inference-2026-11-05.md)から。`inferHumanoidBones`で明示の役割表を作り`prepareHumanoidRig`へ渡す。XRiftでは`./xrift`の`selectRiderRigWithInference`。推定が当てなかった理由（`result.reason`）を記録へ残し、自作骨格・実VRM・実XRiftの結果を分ける。

## 採用版からの統合

N02通常飛行1.0.0を採用。[仕様](specs/N02_NORMAL_FLIGHT_V1.md)と[筋斗雲モデルへの引継ぎ](handoff/NIMBUS_MODEL_INTEGRATION.md)を先に読む。基準は `n02-normal-flight-v1.0.0`。JSONを正本として `npm run replay:n02` で固定dtを再現してから、完成モデルとホストへ接続する。以下の実験履歴を、採用仕様の更新や実XRift確認済みと読み替えない。

## 最新：N02の傾斜飛行と頭の上下維持

[傾斜実験記録](experiments/n02-tilted-ride-2026-10-25.md)から再開する。雲pitch/bank→支持面normal/tangent荷重→支持面内IK→世界復帰を実装。頭の入力世界Qを保持し、胸腰を部分補正、左右脚が傾斜を受ける。114テスト・型・build、傾斜14条件、OFFで旧上下14／水平10／姿勢22が成功。手元VRM2体×8状態×3方向×ON/OFF＝96枚を確認済み。

コアsupportFrame省略・dynamics attitudeEnabled既定falseは旧経路。デモは傾斜ONが既定で上限pitch12/bank18度。靴底厚みとCOMheightは支持面normal投影。VRMは元の頭upが約4度ずれるため、flat静止基準とのdelta＋入力Q差で判定する。回転点加速度は未計算とflagを出す。次は乗り味、足首／衣服の余裕、角運動を含む荷重へ。実XRift・Quest・他者・宙返りは未確認。以下は過去時点の履歴。

## 最新：N02の上下運動と胸腰脚

[上下実験記録](experiments/n02-vertical-ride-2026-10-25.md)から再開する。上下推力／抵抗／制動→荷重代理→圧縮応答→胸腰屈伸・脚IKを結合。N02の約9秒コースを可視脚のある手元VRMで観察できる。95テスト・型・build、上下14条件と水平10／旧姿勢22条件、実VRM42枚を確認済み。比較元A03の3枚は自作骨格で無効、最終A03は実VRMと照合済み。

荷重が小さい／負の区間はZMP・足荷重比がnull。利用側は有効性と理由を確認する。足場は水平＋yawのままで、3Dのbank、宙返り、追跡との両立、実XRift／Quest／他者は次段階。まず今回の身体応答の強弱を比べ、その後足場のpitch／bankへ広げる。以下は企画時点と過去実験の履歴。

## 次の企画：N02の3D飛行

[姿勢・変換企画v1](plans/nimbus-3d-flight-posture-plan-v1.md)を先に読む。ユーザー決定は「通常は頭の上下を保ち、宙返り・背面飛行は拡張技」。上下速度と加速度を分け、3D足場・合成荷重・低荷重と魔法の拘束・連続遷移を計画した。企画のみで上下運動や3D支持IKは未実装。次に実験する場合はE3D-01（足場座標と鉛直1軸）から、入力／前後／計測／未達を保存して進める。既存の実装状態は下記。

## 最新：N02の胸腰足・走行ループ

[走行ループ記録](experiments/n02-ride-loop-2026-10-25.md)と[独立観察](experiments/ride-balance-observer-2026-10-25.md)から再開する。首90度集中を腰／背骨／胸／首へ分散し、固定足目標へIKする。力→移動→COM応答／近似ZMP→身体→重心高さ観測のループを実装。78テスト・型・build、走行10条件、旧頭優先22条件、A01/A03の30枚を確認。

制動の空気椅子状の沈み込みは腰高さ平均・膝表現上限・高さfeedbackで改善。原VRMや私有画像は非公開のまま。これは全身剛体接触の完成ではなく、通常入力での近似バランス＋IKの実験。次は乗り味・動的な肩腕・体格／衣服差の見た目を確認し、実XRift／Quest／他者へ広げるときは別に境界を検証する。

## 最新：持込VRM3体・腕の調整後

[実VRM記録](experiments/real-vrm-2026-10-25.md)と[腕の調整記録](experiments/n02-arm-refinement-2026-10-25.md)を先に読む。3体ともVRM0で、向き・模擬入力・靴底候補を補正。N02は盆を持つような腕を、掌下・肘から手先へ下降・前低後高の構えへ変更した。最終56テスト・型・ビルドと、自作22条件、実VRM27条件＋腕12方向を確認。腕の最終的な格好よさはユーザーの判断を受ける。

A02は脚骨があっても可視脚がないため足裏合格の対象から外す。A03の肩車は衣服・股・頭周辺の干渉調整が残る。私有モデルと画像はlocal-assets/とvrm/に保持し、公開物へ含めない。

## 最新の継続対象：N02筋斗雲・U02肩車

ユーザーが空想帳のN02とU02を選び、サブエージェントで実装・観察を並列に進めることを希望。ローカルデモへ追加し、48テスト・型・ビルド、ブラウザ22条件、初版〜v3の画像27枚を確認しました。小型の乗る側×大型の運ぶ側の肩車は脚と胴の干渉が残り未合格です。次は[実験記録](experiments/selected-poses-2026-10-25.md)と[観察記録](experiments/observer-2026-10-25.md)を読み、手元の実VRMでN02の足裏・衣服、U02の頭・腿・肩支持を比較してください。XRift／Quest／他者同期はまだ未確認です。

支持優先での描画頭移動をVR追跡と両立したと扱わないこと。頭保持優先の支持ずれ、届かない手、深いしゃがみの未達も観測対象です。初版画像を残して修正版と比較し、元アイテムへの反映は別依頼として扱います。

## 以下は初期のR01継続用メモ

次の文をそのまま新しいスレッドへ渡せます。

> このリポジトリを起点に、標準／小型VRMとR01の直立rideを比べ、頭・手・衣服を保ちながら姿勢を調整する実験を進めてください。まずAGENTS.md、README.md、docs/STATUS.md、docs/EXPERIMENTS.mdを読み、既存の検証を通してください。ローカルデモとXRift／Questの結果を区別し、1つの条件を再現してから改善し、前後の計測と判断をdocsへ残してください。元のhead-propeller-rideや公開アイテムへの反映はこの実験とは分けて扱ってください。

- GitHub: https://github.com/toM7x7/xrift-avatar-pose-control
- 現在のローカル: D:/personal_dev/XRift/lab/xrift-avatar-pose-control
- Node.js 22以上、npm ci → npm run dev。
- 用意する素材: A01（標準）、A02（前へずれた小型）、A03（別作者）の実VRM。まずA02を優先。
- VRMはローカルファイル選択で読み込む。リポジトリへ追加しない。
- 最初の乗り物はR01。次にR02の板／R03のグライダー。寸法・前方・腰／手／足の狙いを指定する。
- 新しいスレッドはこの資料を読むところから開始し、旧スレッドの記憶だけで完成・実機確認済みと扱わない。
