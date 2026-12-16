// In-process event bus. Phase 0 runs one API process; phase 1 swaps in Redis pub/sub
// behind the same interface so several API instances can share events (spec 04 §5.3).
import { EventEmitter } from 'node:events';

export type Listener = (message: unknown) => void;

export interface Bus {
  publish(channel: string, message: unknown): void;
  subscribe(channel: string, listener: Listener): () => void;
}

export function memoryBus(): Bus {
  const ee = new EventEmitter();
  ee.setMaxListeners(0);
  return {
    publish: (channel, message) => void ee.emit(channel, message),
    subscribe(channel, listener) {
      ee.on(channel, listener);
      return () => void ee.off(channel, listener);
    },
  };
}
