import { openDb } from '@hopsira/db';
import { memoryBus } from '../src/lib/bus.ts';
import { buildApp, type BuildOptions } from '../src/app.ts';
import { readConfig } from '../src/config.ts';

export async function testApp(env: Record<string, string> = {}, extra: Pick<BuildOptions, 'games' | 'resolver' | 'now' | 'mailer'> = {}) {
  const handle = await openDb({ pgliteDir: 'memory://' });
  const config = readConfig({ PGLITE_DIR: 'memory://', DEMO_LAN_HINT: '0', ...env });
  const bus = memoryBus();
  const { app, demo, loyalty, games, reports } = await buildApp({ db: handle.db, config, logger: false, bus, ...extra });
  await app.ready();
  return {
    app,
    demo,
    loyalty,
    games,
    reports,
    bus,
    db: handle.db,
    async close() {
      await app.close();
      await handle.close();
    },
  };
}
