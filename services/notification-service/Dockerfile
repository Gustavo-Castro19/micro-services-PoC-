FROM node:22-alpine AS builder
WORKDIR /app
COPY services/notification-service/package*.json ./package.json
RUN npm install
COPY services/notification-service/tsconfig.json ./services/notification-service/tsconfig.json
COPY services/notification-service/src/ ./services/notification-service/src/
COPY services/common/ ./services/common/
RUN npx tsc --project services/notification-service/tsconfig.json

FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 3004
CMD ["node", "dist/services/notification-service/src/index.js"]
