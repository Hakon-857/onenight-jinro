# 中継サーバー

オンライン対戦の通信を届けるだけの小さなサーバーです（Cloudflare Workers + Durable Objects）。ブラウザ同士が直接つながらない回線でも遊べるようになります。無料プランで動きます。

ゲームの進行は部屋主のブラウザが担当します。サーバーは役職などの中身を保存しません。

## 立て方（ブラウザだけでOK）

1. https://dash.cloudflare.com/ でアカウントを作る
2. **Workers & Pages** → **Create application** → **Import a repository** の **Get started**
3. GitHubと連携して、`onenight-jinro` を選ぶ
4. 設定を入れて **Save and Deploy**
   - 名前: `jinro-server`（`wrangler.toml` の `name` と同じにしないと失敗します）
   - Root directory（詳細設定の中にあることがあります）: `server`
   - Build command: 空のまま
   - Deploy command: `npx wrangler deploy`
5. 表示された住所（`https://jinro-server.○○○.workers.dev`）を開いて、`jinro-server ok` と出れば成功
6. その住所を `js/config.js` の `SERVER_URL` に書き、`index.html` の `?v=` の数字を全部変える

## うまくいかないとき

- ゲームを別の場所に引っ越したら、`wrangler.toml` の `ALLOWED_ORIGINS` に新しい住所を足す
- 元の直接通信（PeerJS）に戻すには、`SERVER_URL` を `''` に戻す

## 手元で試す

```
cd server
npx wrangler dev
```
