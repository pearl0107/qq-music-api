import { createMqttListenOver } from '@yakult-green-tea/qq-music-api/mqtt';

// 二维码最长存活 3 分钟（上游 QR_TTL_MS），再长的 ttl 一律截断，避免计费失控。
const MAX_TTL_MS = 180_000;

/**
 * Cloudflare 的出向 MQTT WebSocket 连接。
 *
 * 必须等 open 才 resolve：协议层会在 MqttConnect resolve 后立刻发送 CONNECT，
 * 提前 resolve 会把第一帧丢在握手期间。
 */
export const cloudflareMqttConnect = (url, protocol, handlers) =>
  new Promise((resolve, reject) => {
    const socket = new WebSocket(url, protocol);
    socket.binaryType = 'arraybuffer';
    let opened = false;
    const timer = setTimeout(() => {
      socket.close();
      reject(new Error('MQTT handshake timeout'));
    }, 20_000);

    const onOpen = () => {
      opened = true;
      clearTimeout(timer);
      socket.removeEventListener('open', onOpen);
      resolve({
        send: (data) => {
          // data 可能是共享 Buffer 池的一个视图，只发送它覆盖的字节。
          const frame = new Uint8Array(data.byteLength);
          frame.set(data);
          socket.send(frame.buffer);
        },
        close: () => socket.close(),
      });
    };

    socket.addEventListener('open', onOpen);
    socket.addEventListener('message', (event) => handlers.message(event.data));
    socket.addEventListener('close', () => {
      clearTimeout(timer);
      if (opened) handlers.close();
      else reject(new Error('MQTT WebSocket closed before opening'));
    });
    socket.addEventListener('error', () => {
      clearTimeout(timer);
      const error = new Error('MQTT WebSocket error');
      if (opened) handlers.error(error);
      else reject(error);
    });
  });

const isStateChange = (event) => event.type !== 'waiting';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

/**
 * 承载 QQ 扫码登录通道的 Durable Object：持有一条出向 MQTT WebSocket。
 * 只搬运登录阶段的暂态（qrcodeId、二维码图、已收到的 MQTT 事件），
 * 凭证交换留在请求侧，所以这里看不到 credential、musickey 或 token。
 */
export class QqQrChannel {
  constructor(state, env, connect = cloudflareMqttConnect) {
    this.state = state;
    this.connect = connect;
    this.listener = null;
    this.opening = null;
    this.events = [];
    this.image = '';
    this.waiters = [];
  }

  async fetch(request) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/open') {
        const body = await request.json();
        await this.open(String(body.qrcodeId ?? ''), String(body.image ?? ''), Number(body.ttlMs ?? 0));
        return json({ ok: true });
      }
      if (url.pathname === '/image') {
        if (!this.image) return json({ error: 'no qr image' }, 404);
        return json({ image: this.image });
      }
      if (url.pathname === '/poll') {
        const body = await request.json();
        return json({ events: await this.poll(Number(body.budgetMs ?? 0)) });
      }
      if (url.pathname === '/close') {
        await this.release();
        return json({ ok: true });
      }
      return json({ error: 'unknown channel operation' }, 404);
    } catch {
      console.error('[qq-qr-channel] operation failed');
      return json({ error: 'channel operation failed' }, 502);
    }
  }

  async alarm() {
    await this.release();
  }

  async open(qrcodeId, image, ttlMs) {
    if (!qrcodeId) throw new Error('open requires a qrcodeId');
    if (this.opening) return this.opening;
    if (this.listener) return;
    const ttl = Math.min(Math.max(ttlMs, 0), MAX_TTL_MS);
    this.image = image;
    this.opening = (async () => {
      const listener = createMqttListenOver(this.connect)(qrcodeId, (event) => this.record(event), ttl);
      this.listener = listener;
      void listener.done.catch(() => this.record({ type: 'loginFailed', payload: null }));
      await this.state.storage.setAlarm(Date.now() + ttl);
      await listener.ready;
    })();
    try {
      await this.opening;
    } catch (error) {
      await this.release();
      throw error;
    } finally {
      this.opening = null;
    }
  }

  async poll(budgetMs) {
    if (!this.listener) return [{ type: 'timeout', payload: null }];
    if (this.events.some(isStateChange)) return [...this.events];
    await this.waitForChange(Math.min(Math.max(budgetMs, 0), MAX_TTL_MS));
    return [...this.events];
  }

  waitForChange(budgetMs) {
    return new Promise((resolve) => {
      let settled = false;
      let timer;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this.waiters = this.waiters.filter((waiter) => waiter !== done);
        resolve();
      };
      timer = setTimeout(done, budgetMs);
      this.waiters.push(done);
    });
  }

  record(event) {
    this.events.push(event);
    if (!isStateChange(event)) return;
    for (const waiter of [...this.waiters]) waiter();
  }

  async release() {
    this.listener?.close();
    this.listener = null;
    this.image = '';
    for (const waiter of [...this.waiters]) waiter();
    await this.state.storage.deleteAlarm().catch(() => undefined);
  }
}
