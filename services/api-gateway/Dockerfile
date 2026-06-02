FROM node:22-alpine AS builder
WORKDIR /app
COPY services/api-gateway/package*.json ./package.json
RUN npm install
COPY services/api-gateway/tsconfig.json ./services/api-gateway/tsconfig.json
COPY services/api-gateway/src/ ./services/api-gateway/src/
COPY services/common/ ./services/common/
RUN npx tsc --project services/api-gateway/tsconfig.json

FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 3000
CMD ["node", "dist/services/api-gateway/src/index.js"]
