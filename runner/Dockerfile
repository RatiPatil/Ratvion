FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY execute.mjs server.mjs ./
USER node
EXPOSE 2358
CMD ["node","server.mjs"]
