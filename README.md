# QQ Music API

基于 [@yakult-green-tea/qq-music-api](https://github.com/yakult-green-tea/qq-music-api) 的独立部署仓库，提供 QQ 音乐数据访问、扫码登录、个人音乐库管理、歌曲播放链接及推荐等功能。

## 快速开始

需要 Node.js 20 或更新版本。

```sh
npm install
npm start
```

默认端口为 `3200`，可通过环境变量 `PORT` 修改。启动后打开 API Explorer 试用公开接口：

```
http://localhost:3200/explorer
```

## 公开部署

搜索、歌词、榜单等公开接口匿名可用；播放链接和登录态功能需要先扫码登录。未设置 `QQ_SESSION_SECRET` 时，登录相关接口会返回 `501`。

生成随机密钥（三套部署共用）：

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

各部署方式的扫码登录支持情况：

| 部署方式 | 微信扫码 | QQ 扫码 | QQ 音乐 App 扫码 |
| --- | --- | --- | --- |
| Cloudflare Workers（本仓库已含 Durable Object） | ✅ | ✅ | ✅ |
| Docker / Node（本仓库已含 Dockerfile） | ✅ | ✅ | ✅ |
| Vercel（Serverless） | ✅ | ✅（网页登录） | ❌ |

### 方式一：Cloudflare Workers（免费，支持 QQ 音乐 App 扫码）

本仓库已包含 Worker 入口（`worker/index.js`）、QQ 扫码的 Durable Object（`worker/qqQrChannel.js`）与 `wrangler.jsonc`。QQ 音乐 App 扫码依赖一条跨请求的 MQTT 长连接，只有 Durable Object 能承载它。

```sh
npm install
npx wrangler login
npx wrangler deploy
# 把 QQ_SESSION_SECRET 存为 Worker 的 Secret（务必用秘密，不要写成明文）
npx wrangler secret put QQ_SESSION_SECRET
npx wrangler deploy
```

部署完成后，你的域名就是新的 Base URL，例如：

```sh
curl -s "https://你的-worker.workers.dev/search?keyword=海阔天空"
curl -s "https://你的-worker.workers.dev/login/channels"
```

`/login/channels` 会返回 `channels: ["qq","wechat","qqmusic"]`，其中 `qqmusic` 就是“用 QQ 音乐 App 扫码登录”。

### 方式二：Vercel（最省事，仅微信扫码）

本仓库已包含 Vercel 的 Serverless 入口（`api/index.js` 与 `vercel.json`）：

1. 登录 [vercel.com](https://vercel.com)，选择 **Add New → Project**，导入本仓库（用 GitHub 账号授权即可）。
2. 在项目 **Settings → Environment Variables** 中添加 `QQ_SESSION_SECRET`。
3. 保存后到 **Deployments** 页重新部署一次。

```sh
curl -s "https://你的项目名.vercel.app/search?keyword=海阔天空"
```

Vercel 是 Serverless，无法保持 QQ 音乐 App 扫码所需的长连接，因此只提供微信扫码（`qq` 通道走网页登录）。

### 方式三：Docker / Node（自托管，全部通道）

本仓库的 Dockerfile 可直接构建，Node 模式天然支持三种扫码通道：

```sh
docker build -t qq-music-api .
docker run -p 3200:3200 -e QQ_SESSION_SECRET=<你的密钥> qq-music-api
```

## 接口文档

完整的接口说明（搜索、歌词、播放链接、榜单、歌单、扫码登录等）见 [docs/API.md](docs/API.md)。

登录态功能（个人音乐库、登录态播放等）通过扫码登录完成，流程为：

```sh
# 1. 创建登录会话，拿到 unikey
curl -s "http://localhost:3200/login/qr/key?channel=qq"

# 2. 用 unikey 生成二维码
curl -s "http://localhost:3200/login/qr/create?key={unikey}"

# 3. 轮询扫码结果，code=803 表示已确认
curl -s "http://localhost:3200/login/qr/check?key={unikey}"
```

可用通道以 `/login/channels` 返回的 `data.channels` 为准。更多部署配置、接口参数和响应示例见[上游文档](https://github.com/yakult-green-tea/qq-music-api)。

## 注意

本项目与腾讯或 QQ 音乐没有隶属、授权或合作关系，仅供学习使用，请遵守平台条款和内容授权要求。
