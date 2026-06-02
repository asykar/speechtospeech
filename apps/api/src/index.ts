import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { env } from "./env";
import { healthRoute } from "./routes/health.route";
import { roleplayRoute } from "./routes/roleplay.route";
import { realtimeRoute } from "./routes/realtime.route";

const app = new Elysia()
  .use(cors({ origin: env.FRONTEND_ORIGIN }))
  .use(healthRoute)
  .use(roleplayRoute)
  .use(realtimeRoute)
  .listen(env.PORT);

console.log(
  `🦊 Elysia AI Roleplay API is running at http://${app.server?.hostname}:${app.server?.port}`
);
