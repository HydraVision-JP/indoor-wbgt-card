# Indoor WBGT Card

**v1.1.1 · Home Assistant** · [Required integration / 必須の統合](https://github.com/HydraVision-JP/indoor-wbgt)

Product support / 製品のお問い合わせ　[info@hydravision.jp](mailto:info@hydravision.jp)

See the current indoor WBGT estimate and the past 24 hours on one Home Assistant card. Hide the details, the graph or both to fit a smaller screen.

現在の推定WBGTと過去24時間の変化を1枚に表示します。小さな画面では温湿度の詳細と履歴を個別に隠せます。

HydraVision licenses the card code under the MIT License. Keep the copyright and permission notice in the JS file. The integration's lookup table is excluded from this license.

カードの自社開発コードにはMITライセンスを適用します。JS冒頭の著作権表示と許諾文を保持してください。統合の参照表はこのライセンスの対象外です。

## English

The card displays the WBGT estimate, category, temperature, humidity and data status from Indoor WBGT Monitor v1.1.1. You can also display the Discomfort Index. The card follows the Home Assistant profile language (Japanese or English).

### What does DI mean?

In Japan, the **Discomfort Index (DI)** is commonly used to describe how muggy the air feels, especially in summer. It combines air temperature and relative humidity into a single number with no unit. For example, 28 °C and 70% relative humidity give a DI of **78.4** (“Slightly hot”). DI does not measure heat illness risk. The gauge and 24-hour graph show WBGT.

### Show or hide DI

In the card editor, select **Show Discomfort Index (DI) and sensation** (`show_di: true` or `false`). By default, DI is on if the Home Assistant country is Japan and off elsewhere or if unset. This also applies after an upgrade. Your choice overrides the country setting regardless of profile language.

DI appears beside temperature and humidity, or below them on narrow screens. Hiding details hides all three readings and retains your preference. With DI hidden or an integration older than v1.1.0, temperature and humidity share the full row equally. Hiding DI leaves the sensor and its history available in Home Assistant.

**How to read DI** · The labels describe typical sensations. Airflow, clothing and individual differences affect how you feel. A dash means no current reading is available. To see past values, open the room’s DI sensor in Home Assistant.

| Displayed DI / 表示値 | Typical sensation | 体感の目安 |
|---|---|---|
| < 55 | Cold | 寒い |
| 55–59.9 | Chilly | 肌寒い |
| 60–64.9 | Neutral | 暑くも寒くもない |
| 65–69.9 | Comfortable | 快適 |
| 70–74.9 | Not hot | 暑くない |
| 75–79.9 | Slightly hot | やや暑い |
| 80–84.9 | Hot | 暑い |
| ≥ 85 | Very hot | 非常に暑い |

Adapted from [Table 8.4.1, Japanese Ministry of Health, Labour and Welfare / 厚生労働省掲載資料 表8.4.1「体感温度と不快指数」](https://www.mhlw.go.jp/file/06-Seisakujouhou-11130500-Shokuhinanzenbu/0000155147.pdf#page=158). Each threshold starts a new band. The label uses the displayed DI rounded to one decimal place.

Simulated data with DI enabled, DI hidden and DI enabled on a narrow screen.

<img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/en-living-room.png" width="320" alt="Living room with estimated WBGT 26, DI 80.6 (Hot) and a 24-hour peak of 27"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/en-di-off.png" width="320" alt="DI hidden with equal space for temperature and humidity"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/en-narrow.png" width="250" alt="DI below the two readings on a narrow screen">

Compact view and a disconnected sensor in dark mode.

<img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/en-compact.png" width="320" alt="Compact gauge showing Warning at 26"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/en-offline-dark.png" width="320" alt="No current estimate after disconnection">

## Setup

### Windows: open the configuration folder over Samba

If you already have access to the configuration folder, skip to the installation steps.

1. Connect the PC to the same trusted local network as Home Assistant. In Home Assistant OS, open **Settings → Apps → Samba share**. If needed, install [Samba share](https://github.com/home-assistant/addons/blob/master/samba/DOCS.md) and set a username and password under **Configuration**. Check that the `config` share is enabled and the app is running.
2. Press **Win + E** to open File Explorer, then **Ctrl + L**. Enter `\\homeassistant.local\config` and press **Enter**. Substitute your own host name. Use two leading backslashes and omit `http://` and `:8123`.
3. If Windows Security prompts you, enter the username and password configured in **Samba share**. These are separate from your Windows and Home Assistant sign-ins. If only an email field appears, choose **More choices → Use a different account** if available.
4. If that option is missing, the name fails or you see system error 64, try the server’s IPv4 address in File Explorer. Replace the example address in `\\192.168.1.50\config` with the one shown under **Settings → System → Network**. If prompted, use the Samba credentials.

Look for `configuration.yaml` to confirm you opened the right folder. After installation, check for `www\indoor-wbgt-card.js` relative to this folder.

### Install the card

Configure the integration first. Extract the [card ZIP](https://github.com/HydraVision-JP/indoor-wbgt-card/releases) and copy `dist/indoor-wbgt-card.js` to `www/` under the Home Assistant configuration directory. Register `/local/indoor-wbgt-card.js?v=1.1.1` once as a JavaScript module under Settings → Dashboards → ⋮ → Resources. Reload the page. Edit the dashboard → Add card → By card → Indoor WBGT Monitor → select a WBGT device → Save.

When the gauge is grey, check data status. A dash means the current estimate is unavailable. A historical reference is not a current reading. Temperature and humidity can update before the estimated index.

## 日本語

模擬データによる通常表示・小型表示・接続なしの例

### 不快指数（DI）とは

日本で特に夏の蒸し暑さの目安として使われる指標です。気温と相対湿度から計算し、単位はありません。たとえば室温28℃・相対湿度70%では **78.4**（やや暑い）です。熱中症の危険判定には使えません。ゲージと24時間グラフはWBGTを表示します。

### DIの表示切替

カード構成の「設定」→「不快指数（DI）と体感を表示」で切り替えます（`show_di: true` / `false`）。更新時も含め、初期値はHome Assistantの設置国が日本ならON、それ以外と国未設定はOFFです。表示言語にかかわらずカードごとの選択を優先します。

「温湿度・更新情報を表示」をOFFにすると、DIの設定を保持したまま3項目を隠します。狭い画面ではDIを下段に表示し、DIがOFFまたは統合がv1.1.0未満の場合は温湿度だけで横幅を等分します。

**数字の読み方**　68.2なら「快適」、78.4なら「やや暑い」と表示します。上の表のとおり、小数第1位までの表示値で区切り、75.0から「やや暑い」に切り替わります。体感には個人差があり、風や服装でも変わります。値がないときは体感も表示しません。

「―」は現在値がないことを示します。WBGTが推定範囲外でも、室温17.4℃・湿度37.4%ならDIは61.5です。DIを非表示にしても計算や記録は続きます。履歴はHome Assistantで部屋の不快指数センサーを開いて確認できます。

模擬データでの表示例です。左から不快指数あり、非表示、狭い画面の順です。

<img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/ja-living-room.png" width="320" alt="リビングの推定WBGTは26、不快指数は80.6（暑い）、過去24時間の最高値は27"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/ja-di-off.png" width="320" alt="不快指数を隠して室温と湿度を等幅表示"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/ja-narrow.png" width="250" alt="狭い画面では不快指数を下段に表示">

詳細と履歴を隠した表示と、接続が途絶えた場合のダークモード表示です。

<img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/ja-compact.png" width="320" alt="詳細と履歴を隠した警戒表示"> <img src="https://github.com/HydraVision-JP/indoor-wbgt-card/releases/download/v1.1.1/ja-offline-dark.png" width="320" alt="接続が途絶え、現在値が判定不能になった例">

Indoor WBGT Monitor v1.1.1 のデバイスを選ぶとゲージ、区分、4色の凡例、温湿度、不快指数、データ状態を1枚に表示します。HAのプロフィール言語に合わせて日英が切り替わります。

### WindowsからSambaで設定フォルダーを開く

すでに設定フォルダーを開ける場合は、次の導入手順へ進んでください。

1. PCをHome Assistantと同じ信頼できるローカルネットワークに接続します。Home Assistant OSの「設定 → アプリ → Samba share」を開きます。未導入なら[Samba share](https://github.com/home-assistant/addons/blob/master/samba/DOCS.md)をインストールし、「構成」でユーザー名とパスワードを設定します。`config` 共有が有効で、アプリが起動していることを確認します。
2. **Windowsキー + E** でエクスプローラーを開き、**Ctrl + L** でアドレスバーを選択します。`\\homeassistant.local\config` のホスト名を自分の環境に合わせて入力し、Enterを押します。先頭はバックスラッシュ2本です。ブラウザ用の `http://` や `:8123` は付けません。
3. Windowsセキュリティが表示されたら、**Samba shareで設定したユーザー名とパスワード**を入力します。WindowsやHome Assistantのログイン情報とは別です。メールアドレス欄しか表示されない場合は「その他 → 別のアカウントを使用する」があれば選びます。
4. 「その他」がない場合や、ホスト名で開けない場合、システムエラー64が出た場合は、IPv4アドレスで試します。Home Assistantの「設定 → システム → ネットワーク」で確認し、例の `\\192.168.1.50\config` の数字部分を置き換えてエクスプローラーに入力します。認証を求められたらSambaの情報を使います。

`configuration.yaml` が見えれば設定フォルダーです。導入後は、このフォルダーを起点に `www\indoor-wbgt-card.js` があることを確認します。

### カードの導入

統合を設定後、[カードのZIP](https://github.com/HydraVision-JP/indoor-wbgt-card/releases)を展開し、`dist/indoor-wbgt-card.js` を設定フォルダーの `www/` にコピーします。「設定 → ダッシュボード → ⋮ → リソース」で `/local/indoor-wbgt-card.js?v=1.1.1` をJavaScriptモジュールとして一度だけ登録します。再読み込み後、ダッシュボードを編集 → カードを追加 → カード別 → Indoor WBGT Monitor → 対象のWBGTデバイスを選択 → 保存。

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

Replace the JS file, edit the **existing** resource URL to end in `?v=1.1.1` and reload each browser. The old URL can keep a cached copy. Do not add a second entry. To uninstall, remove the cards from all dashboards before removing the shared resource and JS file.

JSを差し替え、**登録済みのURL**の末尾を `?v=1.1.1` に変更し、各端末で再読み込みします。同じURLのままでは旧版が残ることがあります。リソースの重複登録は避けてください。削除時は、すべてのダッシュボードからこのカードを外した後に共有リソースとJSを削除します。

The card contains no lookup table data. [Lookup table terms / 統合の参照表の利用条件](https://github.com/HydraVision-JP/indoor-wbgt/blob/main/TABLE_TERMS.md)
