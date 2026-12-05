FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 UNHIA_DB=/data/unhia.sqlite
COPY package.json server.mjs uni-ai.mjs masi-credits.mjs ./
COPY docs ./docs
EXPOSE 3000
CMD ["node", "server.mjs"]
