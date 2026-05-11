import "dotenv/config";
import Redis from "ioredis";

const RESULTS_STREAM = "arbiter:results";
const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function parseFields(fields) {
  const result = {};

  for (let index = 0; index < fields.length; index += 2) {
    result[fields[index]] = fields[index + 1];
  }

  return result;
}

async function waitForReady(redis) {
  if (redis.status === "ready") {
    return;
  }

  if (redis.status === "wait" || redis.status === "end") {
    await redis.connect();
    return;
  }

  while (redis.status !== "ready") {
    await sleep(100);
  }
}

export function startResultsSubscriber(io, log) {
  const redis = new Redis(redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy(times) {
      return Math.min(times * 100, 2000);
    },
  });

  let lastId = "$";

  redis.on("error", (error) => {
    log.error({ error }, "[Redis] Results subscriber connection error");
  });

  async function listen() {
    try {
      await waitForReady(redis);

      log.info(`[Redis] Listening for results on stream: ${RESULTS_STREAM}`);

      while (true) {
        const response = await redis.xread(
          "BLOCK",
          5000,
          "COUNT",
          1,
          "STREAMS",
          RESULTS_STREAM,
          lastId,
        );

        if (!response) {
          continue;
        }

        for (const [, messages] of response) {
          for (const [messageId, fields] of messages) {
            lastId = messageId;

            const parsedFields = parseFields(fields);

            let payload;
            try {
              payload = JSON.parse(parsedFields.payload);
            } catch (error) {
              log.warn({ error, messageId }, "[Redis] Invalid result payload skipped");
              continue;
            }

            io.emit("arbiter:result", payload);
            log.info(`[Socket.io] Result emitted for commit: ${payload.commitSha ?? "unknown"}`);
          }
        }
      }
    } catch (error) {
      log.error({ error }, "[Redis] Results subscriber failed; retrying");
      setTimeout(listen, 2000);
    }
  }

  listen();
}
