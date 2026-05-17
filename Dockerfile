FROM node:18-alpine

WORKDIR /app

# Install Redis and tools
RUN apk add --no-cache redis su-exec bash

# Copy app
COPY package*.json ./
RUN npm install --production
COPY . .

# Create directories
RUN mkdir -p /app/data /app/uploads /app/exports /app/public/images/logos

EXPOSE 3000

CMD ["node", "server.js"]