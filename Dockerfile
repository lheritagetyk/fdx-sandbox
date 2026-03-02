FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY src/ ./src/

RUN mkdir -p /app/data

EXPOSE 2323

# Seed then start
CMD ["sh", "-c", "node src/db/seed.js && node src/server.js"]
