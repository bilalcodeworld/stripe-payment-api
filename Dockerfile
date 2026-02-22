FROM node:22-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate --schema=./src/prisma/schema.prisma
RUN npm run build

FROM node:22-alpine AS production
WORKDIR /app

COPY package*.json ./
COPY src/prisma ./src/prisma

RUN npm ci --only=production
RUN npx prisma generate --schema=./src/prisma/schema.prisma

COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "dist/server.js"]
