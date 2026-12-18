# Indoor WBGT Card

**v1.0.0 · Home Assistant** · [Required integration / 必須の統合](https://github.com/HydraVision-JP/indoor-wbgt)

Product support / 製品のお問い合わせ　[info@hydravision.jp](mailto:info@hydravision.jp)

See the current indoor WBGT estimate and the past 24 hours on one Home Assistant card. Hide the details, the graph or both to fit a smaller screen.

現在の推定WBGTと過去24時間の変化を1枚に表示します。小さな画面では温湿度の詳細と履歴を個別に隠せます。

HydraVision licenses the card code under the MIT License. Keep the copyright and permission notice in the JS file. The integration's lookup table is excluded from this license.

カードの自社開発コードにはMITライセンスを適用します。JS冒頭の著作権表示と許諾文を保持してください。統合の参照表はこのライセンスの対象外です。

A dashboard card for Indoor WBGT Monitor v1.0.0. It shows the gauge, category, four ranges, temperature, humidity and data status. It follows the Home Assistant profile language (Japanese or English) and does not calculate WBGT itself.

Simulated data · Full, compact and disconnected views

<img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.0.0/en-living-room.png" width="320" alt="Living room with a current estimate of 26 and a 24-hour peak of 27"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.0.0/en-compact.png" width="320" alt="Compact gauge showing Warning at 26"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.0.0/en-offline-dark.png" width="320" alt="No current estimate after disconnection">

## Setup

Configure the integration first. Extract the [card ZIP](https://github.com/HydraVision-JP/indoor-wbgt-card/releases) and copy `dist/indoor-wbgt-card.js` to `www/` under the Home Assistant configuration directory. Register `/local/indoor-wbgt-card.js?v=1.0.0` once as a JavaScript module under Settings → Dashboards → ⋮ → Resources. Reload the page. Edit the dashboard → Add card → By card → Indoor WBGT Monitor → select a WBGT device → Save.

When the gauge is grey, check data status. A dash means the current estimate is unavailable. A historical reference is not a current reading. Temperature and humidity can update before the estimated index.

## 日本語

模擬データによる通常表示・小型表示・接続なしの例

<img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.0.0/ja-living-room.png" width="320" alt="リビングの推定WBGTは26、過去24時間の最高値は27"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.0.0/ja-compact.png" width="320" alt="詳細と履歴を隠した警戒表示"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.0.0/ja-offline-dark.png" width="320" alt="接続が途絶え、現在値が判定不能になった例">

Indoor WBGT Monitor v1.0.0 のデバイスを選ぶとゲージ、区分、4色の凡例、温湿度、データ状態を1枚に表示します。HAのプロフィール言語に合わせて日英が切り替わります。

統合を設定後、[カードのZIP](https://github.com/HydraVision-JP/indoor-wbgt-card/releases)を展開し、`dist/indoor-wbgt-card.js` を設定フォルダーの `www/` にコピーします。「設定 → ダッシュボード → ⋮ → リソース」で `/local/indoor-wbgt-card.js?v=1.0.0` をJavaScriptモジュールとして一度だけ登録します。再読み込み後、ダッシュボードを編集 → カードを追加 → カード別 → Indoor WBGT Monitor → 対象のWBGTデバイスを選択 → 保存。

灰色のゲージと「―」は現在の推定値がない状態です。データ状態を確認し、参考値を現在値として扱わないでください。温湿度は推定値より先に更新される場合があります。

Device activity and input freshness are independent. One recent input can indicate activity for a shared device. Both inputs must be fresh for a current estimate. An overdue report does not prove sensor failure.

同じ機器で片方の報告だけが新しい場合は稼働中と表示できます。現在の推定には両入力の鮮度が必要です。長時間未更新だけで故障とは断定できません。

## Change sensors / 入力センサーの変更

In Settings → Devices & services → Indoor WBGT Monitor, open the room’s menu and choose **Reconfigure**. Change temperature, humidity or the optional connection sensor. Clear the connection field to stop using it. Review how Home Assistant groups the inputs before saving. The output entities keep their IDs. Reports from both new inputs are required after a change.

設定 → デバイスとサービス → Indoor WBGT Monitor → 対象の部屋の「⋮」→「再構成」。温度・湿度・接続を選択し、同一機器かどうかを確認して保存します。任意の接続センサーは空欄で解除できます。既存の出力IDは維持されます。変更後は両入力の再報告が必要です。変更前後で異なるセンサーのデータが同じ履歴に残るため、変更日時を記録してください。

## 履歴と表示設定 / History and display

カードの編集画面で詳細と過去24時間の履歴を個別に切り替えられます。両方をオフにするとゲージ中心の表示になります。履歴をタップすると推定WBGTの詳細が開きます。履歴が空なら、対象の推定WBGTが記録されているか確認してください。

Toggle details and 24-hour history independently in the card editor. Turn both off for a compact gauge. Tap the history to open the estimated WBGT entity. If the graph is empty, check whether Home Assistant records that entity.

## Home Assistant automations

Use each room’s **WBGT guideline** sensor with or without the card. For example, have a speaker announce a Severe warning in the living room and send a phone alert to family members at Danger.

This example posts the time and category in **Home Assistant’s notification panel**. It does not send a phone push notification. A transition from Severe warning (`severe_warning`) to Danger (`danger`) updates the same notification. A jump straight to Danger also triggers it. A drop from Danger to Severe warning does not.

1. In Developer Tools → States, copy the entity ID of the room’s **WBGT guideline** sensor.
2. Create an empty automation, choose **Edit in YAML** from the menu and paste the example. Replace **both** occurrences of `sensor.living_room_wbgt_guideline`, adjust the room name and save. Use a different `notification_id` for each room.

```yaml
alias: Living room WBGT notification
triggers:
  - trigger: state
    entity_id: sensor.living_room_wbgt_guideline
    not_from: "danger"
    to: "severe_warning"
  - trigger: state
    entity_id: sensor.living_room_wbgt_guideline
    to: "danger"
actions:
  - action: persistent_notification.create
    data:
      notification_id: living_room_wbgt
      title: "Living room estimated WBGT"
      message: >-
        At {{ now().strftime('%H:%M') }}, the category changed to {{ 'Danger' if trigger.to_state.state == 'danger' else 'Severe warning' }}.
mode: queued
```

The notification records an event. It stays until dismissed even if the category drops. Check the sensor for the current category. Not assessed sends no notification. When readings resume, entering Severe warning or Danger triggers a new notification.

## オートメーションとの連携

専用カードがなくても、部屋ごとの「学会WBGT区分」を使えます。例えば、厳重警戒でリビングのスピーカーに読み上げさせ、危険で家族のスマートフォンに知らせる、といった使い分けができます。

次の例では **Home Assistantの通知欄** に時刻と区分を表示します。スマートフォンへのプッシュ送信は行いません。厳重警戒（`severe_warning`）から危険（`danger`）に上がると同じ通知を更新し、直接危険になった場合も通知します。危険から厳重警戒に下がったときは通知しません。

1. 「開発者ツール」→「状態」で、対象の部屋の「学会WBGT区分」のエンティティIDをコピーします。
2. 空のオートメーションを作り、メニューの「YAMLで編集」に以下を貼り付けます。`sensor.living_room_wbgt_guideline` を**2か所とも**置き換え、部屋名を変更して保存します。複数の部屋に使う場合は `notification_id` も部屋別にします。

```yaml
alias: リビングの暑さ指数を通知
triggers:
  - trigger: state
    entity_id: sensor.living_room_wbgt_guideline
    not_from: "danger"
    to: "severe_warning"
  - trigger: state
    entity_id: sensor.living_room_wbgt_guideline
    to: "danger"
actions:
  - action: persistent_notification.create
    data:
      notification_id: living_room_wbgt
      title: "リビングの推定WBGT"
      message: >-
        {{ now().strftime('%H:%M') }} に「{{ '危険' if trigger.to_state.state == 'danger' else '厳重警戒' }}」になりました。
mode: queued
```

通知は変化した時点の記録で、区分が下がっても手動で消すまで残ります。現在の区分はセンサーで確認してください。「判定不能」では通知せず、復帰後に厳重警戒・危険になると再び通知します。

## Updates and removal / 更新と削除

Replace the JS file, edit the **existing** resource URL to end in `?v=1.0.0` and reload each browser. The old URL can keep a cached copy. Do not add a second entry. To uninstall, remove the cards from all dashboards before removing the shared resource and JS file.

JSを差し替え、**登録済みのURL**の末尾を `?v=1.0.0` に変更し、各端末で再読み込みします。同じURLのままでは旧版が残ることがあります。リソースの重複登録は避けてください。削除時は、すべてのダッシュボードからこのカードを外した後に共有リソースとJSを削除します。

The card contains no lookup table data. [Lookup table terms / 統合の参照表の利用条件](https://github.com/HydraVision-JP/indoor-wbgt/blob/main/TABLE_TERMS.md)
