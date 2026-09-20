import * as http from 'node:http';
import { createRequestListener } from 'remix/node-fetch-server';
import { router } from './router';

// Runtime-agnostic: start Node.js HTTP server if run in Node directly
const PORT = Number(process.env.PORT || 3000);

if (
  typeof (process.versions as any)?.bun === 'undefined' &&
  process.env.NODE_ENV !== 'test'
) {
  const server = http.createServer(
    createRequestListener((request) => router.fetch(request))
  );
  server.listen(PORT, () => {
    console.log(
      `🚀 Remix 3 + Intlayer server running at http://localhost:${PORT}`
    );
  });
}

// Bun / Deno / Cloudflare Workers
export default {
  port: PORT,
  fetch(request: Request) {
    return router.fetch(request);
  },
};
