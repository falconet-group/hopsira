import { openDb } from '@hopsira/db';
import { buildApp } from './app.ts';
import { loadRootEnv, readConfig } from './config.ts';

loadRootEnv();
const config = readConfig();
const handle = await openDb({ databaseUrl: config.databaseUrl, pgliteDir: config.pgliteDir });
const { app } = await buildApp({ db: handle.db, config });
app.log.info({ database: handle.kind }, 'database ready');

await app.listen({ port: config.port, host: config.host });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await app.close();
    await handle.close();
    process.exit(0);
  });
}
