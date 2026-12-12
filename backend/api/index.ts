import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';

/**
 * Vercel serverless entry point.
 *
 * The Nest app (and its Express handler) is created once per warm function
 * instance and reused across invocations via a cached promise — equivalent
 * to the long-running server in src/main.ts, but lifecycle-managed by Vercel.
 */
let handlerPromise: Promise<(req: any, res: any) => any> | undefined;

async function createHandler() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  await setupApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance();
}

function getHandler() {
  if (!handlerPromise) {
    handlerPromise = createHandler().catch((err) => {
      handlerPromise = undefined; // allow retry on next invocation
      throw err;
    });
  }
  return handlerPromise;
}

export default async (req: any, res: any) => {
  const handler = await getHandler();
  return handler(req, res);
};
