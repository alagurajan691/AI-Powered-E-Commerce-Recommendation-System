import http from "http";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { initSocket } from "./sockets/realtime.js";

const start = async () => {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log("[server] Backend running on port " + env.port);
  });
};

start().catch((error) => {
  console.error("[startup] Failed to start backend", error);
  process.exit(1);
});
