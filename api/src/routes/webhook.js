import redis, { connectRedis } from "../services/redis.js";
import { getInstallationOctokit, githubApp } from "../services/github.js";

export default async function webhookRoutes(fastify) {
  githubApp.webhooks.on("push", async ({ id, payload }) => {
    const owner = payload.repository?.owner?.login ?? payload.repository?.owner?.name;
    const repo = payload.repository?.name;
    const commitSha = payload.after;

    fastify.log.info(
      {
        deliveryId: id,
        repository: payload.repository?.full_name,
        branch: payload.ref,
        commits: payload.commits?.length ?? 0,
      },
      "GitHub push event received",
    );

    if (!owner || !repo || !commitSha) {
      fastify.log.warn({ deliveryId: id }, "Skipping push event with missing repository data");
      return;
    }

    try {
      const octokit = await getInstallationOctokit(payload.installation?.id);
      const diff = await octokit.request("GET /repos/{owner}/{repo}/compare/{basehead}", {
        owner,
        repo,
        basehead: `${payload.before}...${commitSha}`,
        headers: {
          accept: "application/vnd.github.v3.diff",
        },
      });

      const jobData = {
        owner,
        repo,
        commitSha,
        diff: diff.data,
        pushedAt: new Date().toISOString(),
      };

      await connectRedis();
      await redis.xadd("arbiter:jobs", "*", "payload", JSON.stringify(jobData));
      fastify.log.info(`[Redis] Job queued for commit: ${commitSha}`);
    } catch (error) {
      fastify.log.error(
        {
          error,
          deliveryId: id,
          repository: payload.repository?.full_name,
          commitSha,
        },
        "Failed to queue Redis job for push event",
      );
    }
  });

  githubApp.webhooks.onError((error) => {
    fastify.log.error({ error }, "GitHub webhook handler failed");
  });

  fastify.post("/webhook", async (request, reply) => {
    const id = request.headers["x-github-delivery"];
    const name = request.headers["x-github-event"];
    const signature = request.headers["x-hub-signature-256"];

    if (!id || !name || !signature) {
      return reply.code(400).send({ error: "Missing GitHub webhook headers" });
    }

    try {
      await githubApp.webhooks.verifyAndReceive({
        id: String(id),
        name: String(name),
        signature: String(signature),
        payload: request.body,
      });

      return reply.code(202).send({ ok: true });
    } catch (error) {
      request.log.warn({ error }, "Invalid GitHub webhook");
      return reply.code(401).send({ error: "Invalid webhook signature" });
    }
  });
}
