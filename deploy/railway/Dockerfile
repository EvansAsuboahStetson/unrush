FROM node:24.24.0-alpine
WORKDIR /app
COPY scripts/together-relay.ts ./scripts/
COPY src/domain/together.ts ./src/domain/
ENV NODE_ENV=production UNRUSH_CIRCLE_DB=/data/circles.sqlite
CMD ["node","scripts/together-relay.ts"]
