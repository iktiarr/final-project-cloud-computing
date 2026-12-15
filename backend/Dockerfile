# Production Dockerfile for MyTicket Express Backend (Azure Container Apps)
FROM node:20-alpine

WORKDIR /app

# Salin package manifest terlebih dahulu agar layer cache optimal
COPY package*.json ./

# Install hanya production dependencies
RUN npm ci --omit=dev

# Salin source code aplikasi
COPY . .

EXPOSE 5000

ENV NODE_ENV=production
ENV PORT=5000
ENV BACKUP_DB_ENABLED=false

CMD ["node", "src/index.js"]
