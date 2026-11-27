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
