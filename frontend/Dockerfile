FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json .
COPY scripts scripts
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_DEMO_MODE=false
ARG NEXT_PUBLIC_API_URL=http://localhost:8081
ENV NEXT_PUBLIC_DEMO_MODE=$NEXT_PUBLIC_DEMO_MODE
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV RATVION_BACKEND_INTERNAL_URL=http://backend:8081
RUN npm run build
USER node
EXPOSE 3000
CMD ["npm","start"]
