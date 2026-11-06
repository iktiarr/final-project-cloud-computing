# Multi-stage Dockerfile for Node.js Express Backend
FROM node:20-alpine AS base

WORKDIR /app

# Salin package.json & lockfile
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Salin source code
COPY . .

EXPOSE 5000

ENV NODE_ENV=production
ENV PORT=5000

CMD ["npm", "start"]

