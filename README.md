# Indoor WBGT Card

**v0.9.8 · Preview / 事前検証版** · [Required integration / 必須の統合](https://github.com/HydraVision-JP/indoor-wbgt)

HydraVision licenses the card code under the MIT License. Keep the copyright and permission notice in the JS file. The integration's lookup table is excluded from this license.

カードの自社開発コードにはMITライセンスを適用します。JS冒頭の著作権表示と許諾文を保持してください。統合の参照表はこのライセンスの対象外です。

A dashboard card for Indoor WBGT Monitor v0.9.8. It shows the gauge, category, four ranges, temperature, humidity and data status. It follows the Home Assistant profile language (Japanese or English) and does not calculate WBGT itself.

Configure the integration first. For manual setup, copy `dist/indoor-wbgt-card.js` to `www/` under the Home Assistant configuration directory. Register `/local/indoor-wbgt-card.js?v=0.9.8` once as a JavaScript module in dashboard resources. Edit the dashboard → Add card → Indoor WBGT Monitor → select a WBGT device → Save.

When the gauge is grey, check data status. A dash means the current estimate is unavailable. A historical reference is not a current reading. Temperature and humidity can update before the estimated index.

## 日本語

Indoor WBGT Monitor v0.9.8 のデバイスを選ぶとゲージ、区分、4色の凡例、温湿度、データ状態を1枚に表示します。HAのプロフィール言語に合わせて日英が切り替わります。

統合を先に設定します。手動導入では上記JSを設定フォルダーの `www/` に置き、上記URLをダッシュボードのリソースにJavaScriptモジュールとして一度だけ登録します。ダッシュボードを編集 → カードを追加 → Indoor WBGT Monitor → 対象のWBGTデバイスを選択 → 保存。

灰色のゲージと「―」は現在の推定値がない状態です。データ状態を確認し、参考値を現在値として扱わないでください。温湿度は推定値より先に更新される場合があります。

Device activity and input freshness are independent. One recent input can indicate activity for a shared device. Both inputs must be fresh for a current estimate. An overdue report does not prove sensor failure.

同じ機器で片方の報告だけが新しい場合は稼働中と表示できます。現在の推定には両入力の鮮度が必要です。長時間未更新だけで故障とは断定できません。

## Change sensors / 入力センサーの変更

In Settings → Devices & services → Indoor WBGT Monitor, open the room’s menu and choose **Reconfigure**. Change temperature, humidity or the optional connection sensor. Clear the connection field to stop using it. Review how Home Assistant groups the inputs before saving. The output entities keep their IDs. Reports from both new inputs are required after a change.

設定 → デバイスとサービス → Indoor WBGT Monitor → 対象の部屋の「⋮」→「再構成」。温度・湿度・接続を選択し、同一機器かどうかを確認して保存します。任意の接続センサーは空欄で解除できます。既存の出力IDは維持されます。変更後は両入力の再報告が必要です。変更前後で異なるセンサーのデータが同じ履歴に残るため、変更日時を記録してください。

## 履歴と表示設定 / History and display

カードの編集画面で詳細と過去24時間の履歴を個別に切り替えられます。両方をオフにするとゲージ中心の表示になります。履歴をタップすると推定WBGTの詳細が開きます。履歴が空なら、対象の推定WBGTが記録されているか確認してください。

Toggle details and 24-hour history independently in the card editor. Turn both off for a compact gauge. Tap the history to open the estimated WBGT entity. If the graph is empty, check whether Home Assistant records that entity.

更新時はJSファイルを置き換え、既存のリソースURLの版を変更してブラウザーを再読み込みします。カードには参照表データを含みません。参照表の利用条件は統合の説明に記載しています。

To update, replace the JS file, change the version in the existing resource URL and reload the browser. The card contains no lookup table data. See the integration for the terms covering its data.
