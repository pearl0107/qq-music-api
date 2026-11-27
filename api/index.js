import handleRequest from '@yakult-green-tea/qq-music-api/serverless';

export const config = { runtime: 'edge' };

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

export default async function handler(request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(request.url);
  const params = new URLSearchParams(url.search);

  // vercel.json 通过 rewrite 把后端路径注入到 path 参数里，这里还原成后端认识的路径。
  const path = params.get('path') ?? '';
  params.delete('path');

  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized === '/' || normalized === '') {
    return infoResponse();
  }

  const search = params.toString();
  const target = new URL(`${normalized}${search ? `?${search}` : ''}`, url.origin);

  const response = await handleRequest(new Request(target, request), {
    QQ_SESSION_SECRET: process.env.QQ_SESSION_SECRET,
    QQ_SESSION_SECRET_PREVIOUS: process.env.QQ_SESSION_SECRET_PREVIOUS,
  });

  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
