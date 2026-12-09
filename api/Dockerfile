FROM node:22-bookworm-slim AS builder

WORKDIR /app

RUN npm install -g npm@11.12.1

COPY apps/ibid-website/api/package.json ./apps/ibid-website/api/package.json
RUN npm --prefix apps/ibid-website/api install --include=dev

COPY apps/ibid-website/api/tsconfig.json ./apps/ibid-website/api/tsconfig.json
COPY apps/ibid-website/api/src ./apps/ibid-website/api/src
COPY libs/utils ./libs/utils
RUN npm --prefix apps/ibid-website/api run build

FROM node:22-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV API_HOST=0.0.0.0
ENV API_PORT=4510

RUN npm install -g npm@11.12.1

COPY apps/ibid-website/api/package.json ./
RUN npm install --omit=dev

COPY --from=builder /app/apps/ibid-website/api/dist ./dist

RUN mkdir -p /app/node_modules/@ibid /app/public/pages /app/public/images /app/src \
  && ln -s /app/dist/libs/utils/src /app/node_modules/@ibid/utils \
  && touch /app/src/prerender-routes.txt \
  && chown -R node:node /app

USER node

EXPOSE 4510

CMD ["node", "dist/apps/ibid-website/api/src/main.js"]
