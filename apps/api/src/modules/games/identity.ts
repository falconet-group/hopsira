// Who is playing: derived on the server from the guest's order session, never from anything
// the phone claims. Today only demo orders exist; real venue orders plug in another resolver
// (main roadmap phase 1) whose token already carries the branch (spec 06 §8).
import { createHash } from 'node:crypto';
import type { DemoOrderState, OrderEvent } from '@hopsira/contracts';
import type { Bus } from '../../lib/bus.ts';
import { DEMO_VENUE, DemoError, orderChannel, type DemoService } from '../demo/service.ts';

export interface GuestIdentity {
  /** Stable for one order session, opaque, never shown to other guests. */
  playerId: string;
  restaurantId: string;
  branchId: string;
  orderId: string;
}

export interface GuestResolver {
  /** null when the token is unknown, expired, or the order was completed over 10 minutes ago. */
  resolve(token: string): Promise<GuestIdentity | null>;
  /** Calls `onReady` when this guest's order turns Ready. Returns an unsubscribe function. */
  watchReady(identity: GuestIdentity, onReady: () => void): () => void;
}

/** After this long past completion a guest can no longer start or join games (spec 11 §4.1). */
export const PLAY_AFTER_COMPLETED_MS = 10 * 60_000;

export const playerIdFor = (orderId: string) =>
  createHash('sha256').update(`hopsira-player:${orderId}`).digest('base64url').slice(0, 24);

export function demoGuestResolver(demo: DemoService, bus: Bus, now: () => number = Date.now): GuestResolver {
  return {
    async resolve(token) {
      try {
        const row = await demo.find('guest', token);
        if (row.completedAt && now() - row.completedAt.getTime() > PLAY_AFTER_COMPLETED_MS) return null;
        return { playerId: playerIdFor(row.id), orderId: row.id, ...DEMO_VENUE };
      } catch (e) {
        if (e instanceof DemoError) return null;
        throw e;
      }
    },
    watchReady(identity, onReady) {
      return bus.subscribe(orderChannel(identity.orderId), (msg) => {
        const ev = msg as Partial<OrderEvent>;
        const state = ev.state as DemoOrderState | undefined;
        if (ev.type === 'order.status' && state?.status === 'ready') onReady();
      });
    },
  };
}
