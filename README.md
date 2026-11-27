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

## 公开部署（Vercel）

本仓库已包含 Vercel 的 Serverless 入口（`api/index.js` 与 `vercel.json`），可以一键部署到公网：

1. 登录 [vercel.com](https://vercel.com)，选择 **Add New → Project**，导入本仓库（用 GitHub 账号授权即可）。
2. Vercel 会自动识别，不需要额外构建配置。
3. 在项目 **Settings → Environment Variables** 中添加：

   ```env
   QQ_SESSION_SECRET=<至少 32 字节的随机密钥>
   ```

   生成随机密钥：

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

4. 保存后到 **Deployments** 页重新部署一次，让环境变量生效。

部署完成后，你的域名就是新的 Base URL，例如：

```sh
curl -s "https://你的项目名.vercel.app/search?keyword=海阔天空"
curl -s "https://你的项目名.vercel.app/search/hot"
curl -s "https://你的项目名.vercel.app/login/channels"
```

注意：搜索、歌词、榜单等公开接口匿名可用；播放链接和登录态功能需要先扫码登录。Vercel 属于 Serverless 环境，仅支持微信扫码登录（QQ 扫码依赖长连接，Vercel 不支持），且未设置 `QQ_SESSION_SECRET` 时登录相关接口会返回 `501`。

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
