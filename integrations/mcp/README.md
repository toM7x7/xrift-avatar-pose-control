# Motion Note の任意MCP連携

Web単独でVRMAを作成・保存できる。外部AIから使う場合は Node.js 22 以上でリポジトリ直下から `npm ci`、`npm ci --prefix integrations/mcp`、`npm run dev` を実行し、[接続設定例](../../docs/plans/xrift-ttm.md) の絶対パスと `MOTION_NOTE_URL` を手元に合わせる。開発サーバーは `http://127.0.0.1:5228/service/`、環境変数省略時は単体配信用の `http://127.0.0.1:5234/`。

日本語で始める場合は `motion_suggest({"text":"腕を横に広げて、のんびり浅めに3回スクワット"})` を呼ぶ。Webと共通のモデルが `{"motion":"bounce","arms":"open","pace":"slow","count":3,"depth":"high"}` を `draft` として提案する。ブラウザに保存した個人教材は参照しない。提案時点ではリンクの発行や品質検査は行わない。`requiresConfirmation` が示すとおり、利用者に設定を確認してから `draft` を `motion_preview` に渡す。

1. `motion_options({})` で対応する動作を確認。`motion_options({"motion":"bounce","count":1})` で1回の屈伸に使える調整項目を確認する。
2. `motion_preview({"motion":"bounce","count":3,"pace":"slow"})` で検査し、`preview` リンクと編集用の `draft` を受け取る。
3. `motion_adjust({"draft":{"motion":"bounce","count":3,"pace":"slow"},"changes":{"depth":"high","pace":null}})` で3回を維持し、浅くして速さを既定に戻す。次からも最新の `draft` を渡す。
4. リンクをブラウザで開いて確認し、VRMAを保存。VRMはWebで選ぶ。MCPはWebの起動、VRMの読み取り、ファイル保存、外部通信をしない。

立ち待機・しゃがみ待機・しゃがみ歩き・屈伸は定型文と学習済みモデルに対応。手振り・お辞儀・案内・歓迎・バンザイは定型文で指定できる。「左手をゆっくり振って」「深くお辞儀」「右手で高めに案内」「両腕を広げて迎える」「大きくバンザイ」など。左右は本人基準。手振りと案内は既定で右手を使う。

動作や項目が未対応ならエラーを返す。屈伸を1回にすると既存のリズム指定は外れ、返り値の `changes` にも含まれる。単発にリズムを新たに指定することはできない。リンクに入るのは動作設定だけ。外部AIに送る指示自体は利用中のAIの取り扱いに従う。

`npm test --prefix integrations/mcp` で、公式SDKのテストクライアントからローカル標準入出力を確認する。
