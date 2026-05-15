const redis = require('redis');

let redisClient = null;

async function initRedis() {
    try {
        let url = process.env.REDIS_URL;
        if (!url && process.env.REDIS_HOST) {
            const port = process.env.REDIS_PORT || 6379;
            const password = process.env.REDIS_PASSWORD ? `:${process.env.REDIS_PASSWORD}@` : '';
            url = `redis://${password}${process.env.REDIS_HOST}:${port}`;
        }

        if (!url) {
            console.log('⚠️ Redis no configurado, usando sesiones en memoria');
            return null;
        }

        redisClient = redis.createClient({
            url: url,
            socket: {
                reconnectStrategy: (retries) => {
                    if (retries > 10) return new Error('Redis no disponible');
                    return Math.min(retries * 100, 3000);
                }
            }
        });

        redisClient.on('error', (err) => console.error('Redis Error:', err.message));
        redisClient.on('connect', () => console.log('✅ Redis conectado'));

        await redisClient.connect();

        return { client: redisClient, store: null };

    } catch (error) {
        console.error('Error inicializando Redis:', error.message);
        return null;
    }
}

function getRedisClient() { return redisClient; }
function getRedisStore() { return null; }

module.exports = { initRedis, getRedisClient, getRedisStore };
