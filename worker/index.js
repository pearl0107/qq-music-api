import handleRequest from '@yakult-green-tea/qq-music-api/serverless';
import { QqQrChannel } from './qqQrChannel.js';

export { QqQrChannel };

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-QQ-Session',
  'Access-Control-Max-Age': '86400',
};

function infoResponse() {
  return new Response(
    JSON.stringify({
      code: 200,
      name: 'QQ Music API',
      message: 'QQ 音乐 API 已公开部署，接口正常。',
      examples: [
        '/search?keyword=海阔天空&type=song',
        '/search/hot',
        '/getLyric?songmid=001yS0N33yPm1B&isFormat=true',
        '/recommend/toplists',
        '/login/channels',
      ],
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
    },
  );
}

// 二维码在 Durable Object 命名空间里的名字：用密钥 HMAC 派生，让对象名不可猜测。
const channelName = async (qrcodeId, secret) => {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`qr:${qrcodeId}`));
  return [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
};

// 把 Durable Object 包成后端认识的中性 QqQrRelay。
const createRelay = (namespace, secret) => {
  const call = async (qrcodeId, operation, body) => {
    const stub = namespace.get(namespace.idFromName(await channelName(qrcodeId, secret)));
    return stub.fetch(
      new Request(`https://qq-qr-channel${operation}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      }),
    );
  };
  const expectOk = async (response, what) => {
    if (!response.ok) throw new Error(`QQ QR channel ${what} failed: HTTP ${response.status}`);
    return response.json();
  };
  return {
    open: async (qrcodeId, image, ttlMs) => {
      await expectOk(await call(qrcodeId, '/open', { qrcodeId, image, ttlMs }), 'open');
    },
    image: async (qrcodeId) => String((await expectOk(await call(qrcodeId, '/image'), 'image')).image ?? ''),
    poll: async (qrcodeId, budgetMs) => {
      const body = await expectOk(await call(qrcodeId, '/poll', { budgetMs }), 'poll');
      return Array.isArray(body.events) ? body.events : [];
    },
    close: async (qrcodeId) => {
      await expectOk(await call(qrcodeId, '/close'), 'close');
    },
  };
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '') {
      return infoResponse();
    }

    // 有 binding 且有 secret 才提供 relay；否则 /login/channels 只宣告可用的通道。
    const relay =
      env.QQ_QR_CHANNEL && env.QQ_SESSION_SECRET
        ? createRelay(env.QQ_QR_CHANNEL, env.QQ_SESSION_SECRET)
        : undefined;

    const response = await handleRequest(
      request,
      {
        QQ_SESSION_SECRET: env.QQ_SESSION_SECRET,
        QQ_SESSION_SECRET_PREVIOUS: env.QQ_SESSION_SECRET_PREVIOUS,
      },
      { qqRelay: relay },
    );

    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(CORS_HEADERS)) {
      headers.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
