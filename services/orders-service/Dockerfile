FROM node:22-alpine AS builder
WORKDIR /app
COPY services/orders-service/package*.json ./package.json
RUN npm install
COPY services/orders-service/tsconfig.json ./services/orders-service/tsconfig.json
COPY services/orders-service/src/ ./services/orders-service/src/
COPY services/common/ ./services/common/
RUN npx tsc --project services/orders-service/tsconfig.json

FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 3003
CMD ["node", "dist/services/orders-service/src/index.js"]
