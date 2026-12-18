FROM node:24.24.0-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY scripts/eclipse-stream.ts scripts/together-relay.ts ./scripts/
COPY src/domain/duet.ts src/domain/together.ts ./src/domain/
ENV NODE_ENV=production UNRUSH_CIRCLE_DB=/data/circles.sqlite
CMD ["node","scripts/together-relay.ts"]
