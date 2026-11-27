FROM node:24-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3200 \
    QQ_AUTH_STATE_PATH=/app/.auth-state/qq-device.json \
    QQ_AUTH_SESSION_PATH=/app/.auth-state/qq-sessions.json

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

RUN mkdir -p /app/.auth-state && chown node:node /app/.auth-state
USER node

VOLUME ["/app/.auth-state"]
EXPOSE 3200

CMD ["node", "node_modules/@yakult-green-tea/qq-music-api/dist/src/app.js"]
