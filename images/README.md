# 画像について

絵柄テーマごとにフォルダを分けています（`tarot` = 幻想タロット、`pop` = ポップコミック、`dusk` = 宵闇ゴシック）。

| 場所 | 用途 | サイズ |
|---|---|---|
| `テーマ/cards/役職id.webp` | 大きく表示するカード（枠と名前つき） | tarot 534×874 / pop 524×876 / dusk 526×878 |
| `テーマ/thumbs/役職id.webp` | 一覧用の縮小版 | 横 約260 |
| `テーマ/scenes/*.webp` | 場面ごとの背景（tarot と pop はまだ仮画像） | 横長 1536×1024 / 縦長 1024×1536 推奨 |
| `og.jpg` | リンクを貼ったときのプレビュー | 1200×630 |
| `icon.png` | ブラウザのタブのアイコン | 180×180 |

- 役職idは `index.html` の `ROLES` に一覧があります。カード裏面は `back` です。
- 背景のファイル名は `index.html` の `THEMES` で、横長画面用（wide）と縦長画面用（tall）を別々に指定できます。
- 普通の人狼では陣営が変わる役職は、帯の色が違う `vampire_long` と `killer_long` を使います。
- 普通の人狼だけの役職id: `medium` 霊媒師 / `greatmedium` 偉大な霊媒師 / `darkmedium` 闇の霊媒師 / `oracle` 神託者 / `dreamer` 夢師 / `cosplayer` コスプレイヤー / `fixer` フィクサー / `bomber` ボマー / `rich` 富豪 / `lover` 恋人 / `fated` 運命の恋人 / `mentalist` メンタリスト / `paparazzi` パパラッチ / `escapee` 脱獄犯 / `batvamp` 変身した吸血鬼
