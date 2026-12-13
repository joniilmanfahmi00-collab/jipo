import { loadApiEnv } from './lib/load-env';

loadApiEnv();

import { serve } from '@hono/node-server';
import { app } from './app';

const port = Number(process.env.PORT ?? 8787);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`JIPO API berjalan di http://localhost:${info.port}`);
});
