import { openDb } from '@hopsira/db';
import { buildApp } from '../src/app.ts';
import { readConfig } from '../src/config.ts';

export async function testApp(env: Record<string, string> = {}) {
  const handle = await openDb({ pgliteDir: 'memory://' });
  const config = readConfig({ PGLITE_DIR: 'memory://', DEMO_LAN_HINT: '0', ...env });
  const { app, demo } = await buildApp({ db: handle.db, config, logger: false });
  await app.ready();
  return {
    app,
    demo,
    db: handle.db,
    async close() {
      await app.close();
      await handle.close();
    },
  };
}
