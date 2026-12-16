import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AddressInfo } from 'node:net';
import { gameMatch, gameScore } from '@hopsira/db';
import type { DotsAndBoxesState, FourInARowState, RoomView, SnakeAndLaddersState, TicTacToeState } from '@hopsira/games';
import type { GuestIdentity, GuestResolver } from '../src/modules/games/identity.ts';
import { testApp } from './helpers.ts';

type T = Awaited<ReturnType<typeof testApp>>;
let t: T;
afterEach(async () => t?.close());

/** Guests at made-up branches, keyed by token; `ready(token)` plays the order turning Ready. */
function fakeVenues() {
  const guests = new Map<string, GuestIdentity>();
  const watchers = new Map<string, Set<() => void>>();
  const resolver: GuestResolver = {
    resolve: async (token) => guests.get(token) ?? null,
    watchReady(id, cb) {
      const set = watchers.get(id.playerId) ?? new Set();
      set.add(cb);
      watchers.set(id.playerId, set);
      return () => set.delete(cb);
    },
  };
  let n = 0;
  return {
    resolver,
    guest(branchId: string, restaurantId = 'r1') {
      n++;
      const token = `guest${String(n).padStart(27, '0')}`;
      guests.set(token, { playerId: `p${n}`, orderId: `o${n}`, restaurantId, branchId });
      return token;
    },
    ready(token: string) {
      for (const cb of watchers.get(guests.get(token)!.playerId) ?? []) cb();
    },
  };
}

function setup(opts: { clock?: { t: number }; disconnectGraceMs?: number } = {}) {
  const v = fakeVenues();
  const clock = opts.clock;
  return {
    v,
    async start() {
      const games = { ...(clock ? { now: () => clock.t } : {}), disconnectGraceMs: opts.disconnectGraceMs };
      t = await testApp({}, { resolver: v.resolver, games });
      return t;
    },
  };
}

const api = (token: string) => `/api/v1/public/games/guest/${token}`;

async function post(token: string, path: string, payload: unknown = {}) {
  return t.app.inject({ method: 'POST', url: `${api(token)}${path}`, payload: payload as object });
}

async function room(token: string, path: string, payload: unknown = {}) {
  const res = await post(token, path, payload);
  expect(res.statusCode, res.body).toBe(200);
  return res.json() as RoomView<TicTacToeState>;
}

async function pair(a: string, b: string) {
  const first = await room(a, '/match', { game: 'tic-tac-toe' });
  expect(first.status).toBe('waiting');
  const second = await room(b, '/match', { game: 'tic-tac-toe' });
  expect(second).toMatchObject({ roomId: first.roomId, status: 'playing', you: 1 });
  return second.roomId;
}

const view = async (token: string, roomId: string) =>
  (await t.app.inject({ url: `${api(token)}/rooms/${roomId}` })).json() as RoomView<TicTacToeState>;

/** Plays `cells` in turn order, starting with whoever the server picked. */
async function playCells(tokens: [string, string], roomId: string, cells: number[]) {
  let last!: RoomView<TicTacToeState>;
  for (const cell of cells) {
    const now = await view(tokens[0], roomId);
    const mover = tokens[now.turn!]!;
    last = await room(mover, `/rooms/${roomId}/moves`, { seq: now.seq, move: { cell } });
  }
  return last;
}

describe('matchmaking', () => {
  it('pairs two guests at the same branch and never across branches or restaurants', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b2');
    const c = s.v.guest('b1', 'r2');
    const d = s.v.guest('b1');
    await s.start();
    const ra = await room(a, '/match', { game: 'tic-tac-toe' });
    expect((await room(b, '/match', { game: 'tic-tac-toe' })).status).toBe('waiting');
    expect((await room(c, '/match', { game: 'tic-tac-toe' })).status).toBe('waiting');
    const rd = await room(d, '/match', { game: 'tic-tac-toe' });
    expect(rd).toMatchObject({ roomId: ra.roomId, status: 'playing', you: 1 });
    // The guest at the other branch cannot even see the room.
    expect((await t.app.inject({ url: `${api(b)}/rooms/${ra.roomId}` })).statusCode).toBe(404);
  });

  it('refuses games that are not playable here (solo games run on the phone) and unknown guests', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    await s.start();
    expect((await post(a, '/match', { game: 'snake' })).json()).toEqual({ error: 'not_playable' });
    expect((await post(a, '/match', { game: 'minesweeper' })).json()).toEqual({ error: 'not_playable' });
    expect((await post(a, '/match', { game: 'chess' })).statusCode).toBe(400);
    expect((await post('x'.repeat(32), '/match', { game: 'tic-tac-toe' })).statusCode).toBe(404);
  });

  it('cancels a search and gives up after the waiting time', async () => {
    const clock = { t: Date.now() };
    const s = setup({ clock });
    const a = s.v.guest('b1');
    await s.start();
    const r1 = await room(a, '/match', { game: 'tic-tac-toe' });
    expect((await post(a, `/rooms/${r1.roomId}/leave`)).statusCode).toBe(200);
    expect(await view(a, r1.roomId)).toMatchObject({ status: 'closed', result: { reason: 'cancelled' } });

    const r2 = await room(a, '/match', { game: 'tic-tac-toe' });
    t.games.engine.connected(r2.roomId, { playerId: 'p1' } as GuestIdentity, 1);
    clock.t += 91_000;
    t.games.engine.tick();
    expect(await view(a, r2.roomId)).toMatchObject({ status: 'closed', result: { reason: 'expired' } });
  });
});

describe('private rooms', () => {
  it('lets a friend at the same branch join by code; the code is useless elsewhere', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    const elsewhere = s.v.guest('b9');
    await s.start();
    const r = await room(a, '/rooms', { game: 'tic-tac-toe' });
    expect(r.code).toMatch(/^\d{4}$/);
    expect(r.kind).toBe('private');
    expect((await post(elsewhere, '/rooms/join', { code: r.code })).statusCode).toBe(404);
    expect((await post(b, '/rooms/join', { code: 'abcd' })).statusCode).toBe(400);
    const joined = await room(b, '/rooms/join', { code: r.code });
    expect(joined).toMatchObject({ roomId: r.roomId, status: 'playing', code: null });
    // A private room never shows up in quick match.
    const c = s.v.guest('b1');
    expect((await room(c, '/match', { game: 'tic-tac-toe' })).roomId).not.toBe(r.roomId);
  });

  it('rate-limits code guessing', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    await s.start();
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await post(a, '/rooms/join', { code: String(1000 + i) })).statusCode;
    expect(last).toBe(429);
  });
});

describe('moves', () => {
  it('checks every move on the server: turn, seq, shape, cell; records the win', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    await s.start();
    const id = await pair(a, b);
    const start = await view(a, id);
    const tokens: [string, string] = [a, b];
    const mover = tokens[start.turn!]!;
    const waiter = tokens[start.turn === 0 ? 1 : 0]!;

    expect((await post(waiter, `/rooms/${id}/moves`, { seq: start.seq, move: { cell: 0 } })).json()).toMatchObject({
      error: 'not_your_turn',
    });
    expect((await post(mover, `/rooms/${id}/moves`, { seq: start.seq, move: { cell: 9 } })).json().error).toBe('invalid_move');
    expect((await post(mover, `/rooms/${id}/moves`, { seq: start.seq, move: { cell: 0, winner: 1 } })).statusCode).toBe(400);
    const ok = await room(mover, `/rooms/${id}/moves`, { seq: start.seq, move: { cell: 4 } });
    // The same request again (a double tap) is refused, not applied twice.
    const dup = await post(mover, `/rooms/${id}/moves`, { seq: start.seq, move: { cell: 4 } });
    expect(dup.statusCode).toBe(409);
    expect(dup.json()).toMatchObject({ error: 'stale', room: { seq: ok.seq } });
    expect((await post(waiter, `/rooms/${id}/moves`, { seq: ok.seq, move: { cell: 4 } })).json().reason).toBe('cell_taken');

    // Mover takes the middle column (1, 4, 7) while the other plays 0 and 2.
    const end = await playCells(tokens, id, [0, 1, 2, 7]);
    const winner = start.turn!;
    expect(end).toMatchObject({ status: 'finished', result: { winner, draw: false, reason: 'win' } });
    expect(end.state!.line).toEqual([1, 4, 7]);
    expect(end.wins[winner]).toBe(1);
    expect((await post(waiter, `/rooms/${id}/moves`, { seq: end.seq, move: { cell: 8 } })).json().error).toBe('not_playing');

    await new Promise((r) => setTimeout(r, 50));
    const rows = await t.db.select().from(gameMatch);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ gameKey: 'tic-tac-toe', winner, reason: 'win', branchId: 'b1', moves: 5 });
  });

  it('starts a rematch when both ask, with the other player moving first', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    await s.start();
    const id = await pair(a, b);
    const first = (await view(a, id)).turn;
    await playCells([a, b], id, [0, 3, 1, 4, 2]);
    const one = await room(a, `/rooms/${id}/rematch`);
    expect(one).toMatchObject({ status: 'finished', players: [{ rematch: true }, { rematch: false }] });
    const both = await room(b, `/rooms/${id}/rematch`);
    expect(both).toMatchObject({ status: 'playing', round: 2 });
    expect(both.turn).toBe(first === 0 ? 1 : 0);
  });

  it('allows one running game per guest', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    await s.start();
    const id = await pair(a, b);
    expect((await post(a, '/match', { game: 'tic-tac-toe' })).json()).toMatchObject({ error: 'in_game', roomId: id });
  });

  it('four in a row: discs fall, a full column is refused, four across wins', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    await s.start();
    await room(a, '/match', { game: 'four-in-a-row' });
    const id = (await room(b, '/match', { game: 'four-in-a-row' })).roomId;
    type C4 = RoomView<FourInARowState>;
    const tokens: [string, string] = [a, b];
    const drop = async (col: number) => {
      const now = (await view(a, id)) as unknown as C4;
      return (await room(tokens[now.turn!]!, `/rooms/${id}/moves`, { seq: now.seq, move: { col } })) as unknown as C4;
    };
    const opener = ((await view(a, id)) as unknown as C4).turn!;
    // Fill column 6 (six discs), then the next drop there is refused.
    for (let i = 0; i < 6; i++) await drop(6);
    const now = await view(a, id);
    const res = await post(tokens[now.turn!]!, `/rooms/${id}/moves`, { seq: now.seq, move: { col: 6 } });
    expect(res.json()).toMatchObject({ error: 'invalid_move', reason: 'column_full' });
    // The opener goes across the bottom row (0..3) while the other stacks on top of it.
    let end!: C4;
    for (const col of [0, 0, 1, 1, 2, 2, 3]) end = await drop(col);
    expect(end).toMatchObject({ status: 'finished', result: { winner: opener, reason: 'win' } });
    expect(end.state!.line).toEqual([35, 36, 37, 38]);
  });

  it('snake and ladders: the server rolls the die, turns alternate, the first to 100 wins', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    await s.start();
    await room(a, '/match', { game: 'snake-and-ladders' });
    const id = (await room(b, '/match', { game: 'snake-and-ladders' })).roomId;
    type SL = RoomView<SnakeAndLaddersState>;
    const tokens: [string, string] = [a, b];
    let now = (await view(a, id)) as unknown as SL;
    expect(now.state!.pos).toEqual([0, 0]);
    // Out of turn, and a phone trying to choose its own number, are both refused.
    const other = now.turn === 0 ? 1 : 0;
    expect((await post(tokens[other]!, `/rooms/${id}/moves`, { seq: now.seq, move: { roll: true } })).json())
      .toMatchObject({ error: 'not_your_turn' });
    expect((await post(tokens[now.turn!]!, `/rooms/${id}/moves`, { seq: now.seq, move: { roll: true, die: 6 } })).statusCode).toBe(400);

    // A long round rolled this fast would pass the 30-moves-in-10-seconds limit, which real
    // play never gets near: the clock moves on 10 seconds every 20 rolls.
    const realNow = Date.now;
    let shift = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => realNow() + shift);
    let rolls = 0;
    while (now.status === 'playing' && rolls < 2000) {
      if (rolls % 20 === 19) shift += 10_000;
      const seat = now.turn!;
      const before = now.state!.pos[seat];
      now = (await room(tokens[seat]!, `/rooms/${id}/moves`, { seq: now.seq, move: { roll: true } })) as unknown as SL;
      rolls++;
      const last = now.state!.last!;
      expect(last).toMatchObject({ seat, from: before });
      expect(last.die).toBeGreaterThanOrEqual(1);
      expect(last.die).toBeLessThanOrEqual(6);
      expect(now.state!.pos[seat]).toBe(last.to);
      if (now.status === 'playing') expect(now.turn).toBe(seat === 0 ? 1 : 0);
    }
    vi.restoreAllMocks();
    expect(now.status).toBe('finished');
    const winner = now.state!.pos.indexOf(100);
    expect(now.result).toEqual({ winner, draw: false, reason: 'win' });

    await new Promise((r) => setTimeout(r, 50));
    const rows = await t.db.select().from(gameMatch);
    expect(rows[0]).toMatchObject({ gameKey: 'snake-and-ladders', moves: rolls });
  });

  it('dots and boxes: closing a box keeps the turn; the round ends when all 16 boxes are taken', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    const b = s.v.guest('b1');
    await s.start();
    const tokens: [string, string] = [a, b];
    const first = await room(a, '/match', { game: 'dots-and-boxes' });
    const id = (await room(b, '/match', { game: 'dots-and-boxes' })).roomId;
    expect(first.roomId).toBe(id);
    type DB = RoomView<DotsAndBoxesState>;
    const line = async (kind: 'h' | 'v', index: number) => {
      const now = (await view(a, id)) as unknown as DB;
      return (await room(tokens[now.turn!]!, `/rooms/${id}/moves`, { seq: now.seq, move: { kind, index } })) as unknown as DB;
    };

    const opener = ((await view(a, id)) as unknown as DB).turn!;
    expect((await post(tokens[opener]!, `/rooms/${id}/moves`, { seq: (await view(a, id)).seq, move: { kind: 'h', index: 20 } })).json())
      .toMatchObject({ error: 'invalid_move', reason: 'no_such_line' });
    // Four sides of the top-left box; the fourth is drawn by the player who did not open.
    await line('h', 0);
    await line('h', 4);
    await line('v', 0);
    const closer = opener === 0 ? 1 : 0;
    const boxed = await line('v', 1);
    expect(boxed.state!.boxes[0]).toBe(closer);
    expect(boxed.turn).toBe(closer);

    let end = boxed;
    while (end.status === 'playing') {
      const st = end.state!;
      const free = st.h.indexOf(null);
      end = free >= 0 ? await line('h', free) : await line('v', st.v.indexOf(null));
    }
    const boxes = end.state!.boxes;
    const [n0, n1] = [boxes.filter((x) => x === 0).length, boxes.filter((x) => x === 1).length];
    expect(n0 + n1).toBe(16);
    expect(end.status).toBe('finished');
    expect(end.result).toEqual(
      n0 === n1 ? { winner: null, draw: true, reason: 'draw' } : { winner: n0 > n1 ? 0 : 1, draw: false, reason: 'win' },
    );

    await new Promise((r) => setTimeout(r, 50));
    const rows = await t.db.select().from(gameMatch);
    expect(rows[0]).toMatchObject({ gameKey: 'dots-and-boxes', moves: 40 });
  });
});

describe('interruptions', () => {
  it('a player who leaves mid-round loses it; one who runs out of time loses it', async () => {
    const clock = { t: Date.now() };
    const s = setup({ clock });
    const [a, b, c, d] = [s.v.guest('b1'), s.v.guest('b1'), s.v.guest('b1'), s.v.guest('b1')];
    await s.start();
    const id = await pair(a, b);
    await post(a, `/rooms/${id}/leave`);
    expect(await view(b, id)).toMatchObject({ status: 'closed', result: { winner: 1, reason: 'left' } });

    const id2 = await pair(c, d);
    const late = (await view(c, id2)).turn;
    clock.t += 31_000;
    t.games.engine.tick();
    expect(await view(c, id2)).toMatchObject({ status: 'finished', result: { winner: late === 0 ? 1 : 0, reason: 'timeout' } });
  });

  it('waits for a dropped connection before ending the round', async () => {
    const clock = { t: Date.now() };
    const s = setup({ clock, disconnectGraceMs: 10_000 });
    const [a, b] = [s.v.guest('b1'), s.v.guest('b1')];
    await s.start();
    const id = await pair(a, b);
    const ia = { playerId: 'p1' } as GuestIdentity;
    const ib = { playerId: 'p2' } as GuestIdentity;
    t.games.engine.connected(id, ia, 1);
    t.games.engine.connected(id, ib, 1);
    t.games.engine.connected(id, ia, -1);
    expect((await view(b, id)).players[0].connected).toBe(false);
    clock.t += 6_000;
    t.games.engine.tick();
    t.games.engine.connected(id, ia, 1); // back in time
    clock.t += 6_000;
    t.games.engine.tick();
    expect((await view(b, id)).status).toBe('playing');
    t.games.engine.connected(id, ia, -1);
    clock.t += 10_000;
    t.games.engine.tick();
    expect(await view(b, id)).toMatchObject({ status: 'closed', result: { winner: 1, reason: 'left' } });
  });

  it('pauses the round when an order turns Ready, then ends it with no winner', async () => {
    const clock = { t: Date.now() };
    const s = setup({ clock });
    const [a, b] = [s.v.guest('b1'), s.v.guest('b1')];
    await s.start();
    const id = await pair(a, b);
    s.v.ready(a);
    const paused = await view(b, id);
    expect(paused).toMatchObject({ status: 'playing', turn: null, players: [{ orderReady: true }, { orderReady: false }] });
    expect(paused.pausedUntil).toBeTruthy();
    expect((await post(b, `/rooms/${id}/moves`, { seq: paused.seq, move: { cell: 0 } })).json().error).toBe('paused');
    clock.t += 61_000;
    t.games.engine.tick();
    expect(await view(b, id)).toMatchObject({ status: 'closed', result: { winner: null, reason: 'order_ready' } });
  });
});

describe('demo guests', () => {
  it('play with their demo order token; Ready from the staff screen pauses the game', async () => {
    t = await testApp();
    const order = async () =>
      (await t.app.inject({ method: 'POST', url: '/api/v1/public/demo/orders', payload: {} })).json() as {
        guestToken: string;
        staffToken: string;
      };
    const a = await order();
    const b = await order();
    const id = await pair(a.guestToken, b.guestToken);
    await t.app.inject({
      method: 'POST',
      url: `/api/v1/public/demo/staff/${a.staffToken}/status`,
      payload: { status: 'ready' },
    });
    const v = await view(b.guestToken, id);
    expect(v.players[0].orderReady).toBe(true);
    expect(v.pausedUntil).toBeTruthy();
    // The other guest's token cannot touch a room they are not in, and staff tokens are not guests.
    expect((await t.app.inject({ url: `${api(a.staffToken)}/rooms/${id}` })).statusCode).toBe(404);
  });
});

describe('live updates', () => {
  it('streams the opponent move to the other phone', async () => {
    const s = setup();
    const [a, b] = [s.v.guest('b1'), s.v.guest('b1')];
    await s.start();
    await t.app.listen({ port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${(t.app.server.address() as AddressInfo).port}${api('')}`;
    const id = await pair(a, b);
    const start = await view(a, id);
    const tokens = [a, b];
    const watcher = tokens[start.turn === 0 ? 1 : 0]!;
    const mover = tokens[start.turn!]!;

    const ac = new AbortController();
    const res = await fetch(`${base}${watcher}/rooms/${id}/stream?after=${start.seq}`, { signal: ac.signal });
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const reader = res.body!.getReader();
    let text = '';
    const until = async (want: string) => {
      while (!text.includes(want)) {
        const { value, done } = await reader.read();
        if (done) break;
        text += new TextDecoder().decode(value);
      }
    };
    await until('ready-to-stream');
    await room(mover, `/rooms/${id}/moves`, { seq: (await view(a, id)).seq, move: { cell: 4 } });
    await until('"cells":[null,null,null,null,');
    ac.abort();
    expect(text).toContain('event: room.state');
  });
});

describe('solo scores', () => {
  it('stores a solo score as unverified and refuses scores for two-player games', async () => {
    const s = setup();
    const a = s.v.guest('b1');
    await s.start();
    expect((await post(a, '/scores', { game: '2048', score: 2048, durationMs: 60_000 })).statusCode).toBe(201);
    expect((await post(a, '/scores', { game: 'tic-tac-toe', score: 1, durationMs: 1 })).json().error).toBe('solo_only');
    expect((await post(a, '/scores', { game: 'snake', score: -1, durationMs: 1 })).statusCode).toBe(400);
    const rows = await t.db.select().from(gameScore);
    expect(rows).toEqual([expect.objectContaining({ gameKey: '2048', score: 2048, verified: false, playerRef: 'p1' })]);
  });
});
