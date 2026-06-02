import { Elysia } from 'elysia';
import { swagger } from '@elysiajs/swagger';
import { cors } from '@elysiajs/cors';
import { env } from './env';
import { healthRoute } from './routes/health.route';
import { roleplayRoute } from './routes/roleplay.route';
import { realtimeRoute } from './routes/realtime.route';

const app = new Elysia()
  .use(
    swagger({
      documentation: {
        info: {
          title: 'AI Roleplay API',
          version: '1.0.0',
        },
      },
    }),
  )
  .use(cors({ origin: env.FRONTEND_ORIGIN }))
  .use(healthRoute)
  .use(roleplayRoute)
  .use(realtimeRoute)
  .listen(env.PORT);

console.log(
  `🦊 Elysia AI Roleplay API is running at http://${app.server?.hostname}:${app.server?.port}`,
);
