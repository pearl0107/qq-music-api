# QQ 音乐 API v3.3.9

基于 [@yakult-green-tea/qq-music-api](https://github.com/yakult-green-tea/qq-music-api) 的独立部署服务，提供 QQ 音乐搜索、歌词、播放链接、榜单、歌单与登录态等接口。本项目与腾讯或 QQ 音乐没有隶属、授权或合作关系，仅供学习使用。

## 状态

- Base URL：`http://localhost:3200`（本地运行）或你的部署域名
- 包版本：`3.3.9`
- 交互式文档 / 调试台：`{BASE}/explorer`

## 通用约定

- 除登录写操作外，接口均为 `GET`，响应为 JSON。
- 默认开启 CORS（`Access-Control-Allow-Origin: *`），网页小组件可直接跨域调用。
- 搜索、热搜、歌词、歌曲详情、榜单、歌单等公开接口匿名可用；`/getMusicPlay` 播放链接匿名受限，需扫码登录后携带会话请求。
- 歌曲唯一标识为 `songmid`，即搜索结果里 `items[].mid` 的值（形如 `001yS0N33yPm1B`）。
- `page` 从 1 开始；搜索接口 `limit` 默认 10、最大 20。

## 常用接口

### 搜索

搜索歌曲 / 歌手 / 专辑 / 歌单。

```
GET /search
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| keyword | string | 是 | 关键词，最长 60 字 |
| type | string | 否 | `song`（默认）/ `singer` / `album` / `playlist` |
| page | number | 否 | 页码，默认 1 |
| limit | number | 否 | 每页条数，默认 10，最大 20 |

```sh
curl -s "http://localhost:3200/search?keyword=海阔天空&type=song&limit=2"
```

```json
{
  "code": 200,
  "type": "song",
  "page": 1,
  "limit": 2,
  "total": 1269,
  "more": true,
  "items": [
    {
      "mid": "001yS0N33yPm1B",
      "name": "海阔天空",
      "singer": [{ "name": "BEYOND" }],
      "album": { "mid": "003KcZIl1dD1yg", "name": "乐与怒" },
      "interval": 326
    }
  ]
}
```

`items[].mid` 就是 `songmid`，后续取歌词、播放链接都要用它。

### 热搜

```
GET /search/hot
```

```sh
curl -s "http://localhost:3200/search/hot"
```

```json
{
  "code": 200,
  "hotkeys": [
    { "keyword": "传奇", "title": "传奇", "description": "正在热搜" }
  ]
}
```

### 搜索联想

```
GET /search/suggest
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| keyword | string | 是 | 输入的关键词 |

```sh
curl -s "http://localhost:3200/search/suggest?keyword=海"
```

```json
{
  "code": 200,
  "keyword": "海",
  "suggestions": ["海阔天空", "海底", "海来阿木"]
}
```

### 歌曲详情

```
GET /getSongInfo/{songmid}
```

`songmid` 也可以放在 query：`GET /getSongInfo?songmid=...`。

```sh
curl -s "http://localhost:3200/getSongInfo/001yS0N33yPm1B"
```

```json
{
  "response": {
    "code": 0,
    "songinfo": {
      "code": 0,
      "data": { "info": { "name": "海阔天空", "singer": ["BEYOND"] } }
    }
  }
}
```

### 歌词

```
GET /getLyric?songmid={songmid}&isFormat=true
```

注意：`songmid` 是 query 参数，不是路径参数。

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| songmid | string | 是 | 歌曲 mid |
| isFormat | boolean | 否 | `true` / `1` 返回格式化后的逐行歌词 |

```sh
curl -s "http://localhost:3200/getLyric?songmid=001yS0N33yPm1B&isFormat=true"
```

```json
{
  "response": {
    "retcode": 0,
    "code": 0,
    "subcode": 0,
    "lyric": { "lyric": "[ti:海阔天空]\n[ar:BEYOND]\n[al:乐与怒]" }
  }
}
```

### 播放链接

```
GET /getMusicPlay/{songmid}?quality=128
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| quality | string | 否 | `128`（默认）/ `320` / `m4a` / `ape` / `flac` / `best` |
| preview | string | 否 | `1` 表示取试听片段 |

返回 `data.playUrl.{songmid}.url` 即可直接给 `<audio>` 播放的地址。

```sh
curl -s "http://localhost:3200/getMusicPlay/001yS0N33yPm1B?quality=128"
```

匿名状态下热门歌通常拿不到链接：

```json
{
  "data": {
    "playUrl": {
      "001yS0N33yPm1B": {
        "url": "",
        "error": "暂无播放链接",
        "restriction": { "key": "url_unavailable" }
      }
    }
  }
}
```

扫码登录后带会话请求，`url` 才会返回真实播放地址；匿名仅可能拿到 128k，更高音质需要登录。

### 榜单列表

```
GET /recommend/toplists
```

```sh
curl -s "http://localhost:3200/recommend/toplists"
```

```json
{
  "code": 200,
  "groups": [
    {
      "id": 0,
      "name": "巅峰榜",
      "toplists": [
        { "id": 62, "title": "飙升榜", "period": "2026-11-27", "total": 100 }
      ]
    }
  ]
}
```

### 榜单歌曲

```
GET /recommend/toplist
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 榜单 id（来自榜单列表的 `toplists[].id`） |
| period | string | 否 | 期数（日榜 `YYYY-MM-DD`），留空取最新一期 |
| offset | number | 否 | 偏移量，默认 0 |
| limit | number | 否 | 条数，默认 20，最大 100 |

```sh
curl -s "http://localhost:3200/recommend/toplist?id=62"
```

### 新歌速递

```
GET /recommend/new-songs?area=5
```

`area` 是正整数地区 id，不给默认 `5`（最新）；可用地区见响应的 `areas` 字段。

```sh
curl -s "http://localhost:3200/recommend/new-songs"
```

### 歌单分类

```
GET /recommend/categories
```

```sh
curl -s "http://localhost:3200/recommend/categories"
```

```json
{
  "code": 200,
  "groups": [
    { "id": 1, "name": "热门推荐", "categories": [{ "id": 59, "name": "经典" }] }
  ]
}
```

### 分类歌单

```
GET /recommend/category-playlists
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | number | 是 | 分类 id（来自 `/recommend/categories`） |
| page | number | 否 | 页码，默认 1 |
| limit | number | 否 | 条数，默认 20，最大 40 |

```sh
curl -s "http://localhost:3200/recommend/category-playlists?id=59"
```

### 歌单详情

```
GET /getSongListDetail/{disstid}
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| disstid | string | 是 | 歌单 id（可放路径或 query） |

```sh
curl -s "http://localhost:3200/getSongListDetail/7510340418"
```

```json
{
  "response": {
    "code": 0,
    "cdlist": [
      { "disstid": "7510340418", "dissname": "男人的一生的新发风向" }
    ]
  }
}
```

## 登录（扫码）

需要播放链接、个人歌单、喜欢列表等登录态功能时，按下面的流程扫码登录：

1. 查看可用通道

```
GET /login/channels
```

2. 创建登录会话，拿到 `unikey`

```
GET /login/qr/key?channel=qq
```

`channel` 支持 `qq` / `wechat` / `qqmusic`（以 `/login/channels` 返回为准）。

3. 用 `unikey` 生成二维码

```
GET /login/qr/create?key={unikey}
```

响应的 `data.qrimg` 是二维码图片，用对应 App 扫码。

4. 轮询确认结果

```
GET /login/qr/check?key={unikey}
```

返回 `code: 803` 表示已确认，同时服务端会下发会话 Cookie；之后的请求携带该 Cookie 即可。

5. 查看 / 退出登录

```
GET /login/status
GET /logout
```

## 调试部分

```sh
curl -s http://localhost:3200/search/hot
curl -s "http://localhost:3200/search?keyword=海阔天空&type=song&limit=5"
curl -s "http://localhost:3200/search/suggest?keyword=海"
curl -s "http://localhost:3200/getSongInfo/001yS0N33yPm1B"
curl -s "http://localhost:3200/getLyric?songmid=001yS0N33yPm1B&isFormat=true"
curl -s "http://localhost:3200/getMusicPlay/001yS0N33yPm1B?quality=128"
curl -s http://localhost:3200/recommend/toplists
curl -s "http://localhost:3200/recommend/toplist?id=62"
curl -s "http://localhost:3200/recommend/categories"
curl -s "http://localhost:3200/getSongListDetail/7510340418"
```

## 错误与限制

- 匿名调用 `/getMusicPlay` 对热门 / 付费歌曲通常返回 `url: ""` 与 `error: "暂无播放链接"`；登录后可缓解，VIP 专享歌仍可能拿不到。
- 部署到 Serverless（Vercel / Cloudflare Workers）时，搜索与播放可能比本地 Node 部署更受限。
- 设备身份有数量上限，遇到 `20279` 请先在 QQ 音乐 App 的设备管理里清理旧设备后重新扫码。

更多接口、参数与错误码，见交互式文档 `{BASE}/explorer` 与[上游仓库](https://github.com/yakult-green-tea/qq-music-api)。
