# 比較に使う歩行・走行の公開データ

`gait-reference.json` は、健康な成人の関節角の平均と標準偏差（1 周期を 0〜100% の 101 点）です。使い道は 2 つです。

1. **脚の数値を決める**：エンジンの脚の 21 項目（速さによる変化も含めて係数 42 個、`src/body/params.mjs` の `LEG`）は、0.8・1.2・1.6 m/s の平均曲線に近づくように `scripts/calibrate.mjs` が決めた。曲線そのものを再生しているわけではない。
2. **出来た動きを測る**：残りの 6 つの速さ（0.45・0.59・1.0・1.41・1.8・1.99 m/s）は数値合わせに使っていないので、当てはまりの確認になる（`scripts/score.mjs`）。

どちらの数値もこの生成器の設計値で、人体の正常値ではありません。

- 歩行：Fukuchi CA, Fukuchi RK, Duarte M (2018) *A public dataset of overground and treadmill walking kinematics and kinetics in healthy individuals.* PeerJ 6:e4640. [doi:10.7717/peerj.4640](https://doi.org/10.7717/peerj.4640)、データ [doi:10.6084/m9.figshare.5722711](https://doi.org/10.6084/m9.figshare.5722711)。CC BY 4.0。若年成人（21〜37 歳）の速度別。
- 走行：Fukuchi RK, Fukuchi CA, Duarte M (2017) *A public dataset of running biomechanics…* PeerJ 5:e3298. [doi:10.7717/peerj.3298](https://doi.org/10.7717/peerj.3298)。CC BY 4.0。
- 速度別の平均と SD への集計は [EdilsonBorba/marcha-opencap](https://github.com/EdilsonBorba/marcha-opencap)（MIT）の `dados/normas.json` による。ここでは若年成人の股・膝・足首の矢状面だけを抜き出し、値は変えていない。

骨盤の傾きを含む股関節角や、立位を 0 とする足首角の「ゼロ点」は、アバターの基準姿勢と一致しません。比較では関節ごとに全速度共通の定数を 1 つだけ合わせ、その値も結果に書きます。
