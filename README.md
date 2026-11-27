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

## 登录

需要个人音乐库、登录态播放等功能时，通过扫码登录：

```sh
curl -X POST http://localhost:3200/login/qr -H 'Content-Type: application/json' -d '{"channel":"qq"}'
```

可用通道以 `/login/channels` 返回的 `data.channels` 为准。更多部署配置、接口参数和响应示例见[上游文档](https://github.com/yakult-green-tea/qq-music-api)。

## 注意

本项目与腾讯或 QQ 音乐没有隶属、授权或合作关系，仅供学习使用，请遵守平台条款和内容授权要求。
