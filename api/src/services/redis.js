import "dotenv/config";
import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";

const redis = new Redis(redisUrl, {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  retryStrategy(times) {
    return Math.min(times * 100, 2000);
  },
});

redis.on("error", (error) => {
  console.error(`[Redis] Connection error: ${error.message}`);
});

let connectionPromise;

export async function connectRedis() {
  if (redis.status === "ready") {
    return redis;
  }

  connectionPromise ??= redis.connect().finally(() => {
    connectionPromise = undefined;
  });

  await connectionPromise;
  return redis;
}

export default redis;
