import { defineConfig } from 'vitest/config';

// Every test boots its own in-memory Postgres (PGlite) and runs all migrations, which takes a
// few seconds on a busy machine: the default 5 s made the first test of a file time out at random.
export default defineConfig({ test: { testTimeout: 20_000, hookTimeout: 20_000 } });
