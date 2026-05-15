FROM node:18-alpine

WORKDIR /app

# Install PostgreSQL, Redis, and tools
RUN apk add --no-cache postgresql postgresql-contrib redis su-exec bash

# Copy app
COPY package*.json ./
RUN npm install --production
COPY . .

# Create directories
RUN mkdir -p /app/data /app/uploads /app/exports /app/public/images/logos /run/postgresql /var/log/postgresql && \
    chown -R postgres:postgres /run/postgresql /var/log/postgresql

# Make entrypoint executable
RUN chmod +x docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
