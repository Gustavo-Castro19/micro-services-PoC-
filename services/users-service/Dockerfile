FROM node:22-alpine AS builder
WORKDIR /app
COPY services/users-service/package*.json ./package.json
RUN npm install
COPY services/users-service/tsconfig.json ./services/users-service/tsconfig.json
COPY services/users-service/src/ ./services/users-service/src/
RUN npx tsc --project services/users-service/tsconfig.json

FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 3001
CMD ["node", "dist/services/users-service/src/index.js"]
