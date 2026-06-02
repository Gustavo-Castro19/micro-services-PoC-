FROM node:22-alpine AS builder
WORKDIR /app
COPY services/catalog-service/package*.json ./package.json
RUN npm install
COPY services/catalog-service/tsconfig.json ./services/catalog-service/tsconfig.json
COPY services/catalog-service/src/ ./services/catalog-service/src/
RUN npx tsc --project services/catalog-service/tsconfig.json

FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 3002
CMD ["node", "dist/services/catalog-service/src/index.js"]
