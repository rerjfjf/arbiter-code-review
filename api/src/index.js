import "dotenv/config";
import Fastify from "fastify";
import websocket from "@fastify/websocket";
import { Server } from "socket.io";
import webhookRoutes from "./routes/webhook.js";
import { startResultsSubscriber } from "./services/resultsSubscriber.js";

const app = Fastify({
  logger: true,
});

app.register(websocket);

app.addContentTypeParser("application/json", { parseAs: "string" }, (_, body, done) => {
  done(null, body);
});

app.get("/health", async () => ({
  ok: true,
  service: "arbiter-api",
}));

app.register(webhookRoutes);

const io = new Server(app.server, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  app.log.info(`[Socket.io] Client connected: ${socket.id}`);
});

startResultsSubscriber(io, app.log);

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "0.0.0.0";

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
