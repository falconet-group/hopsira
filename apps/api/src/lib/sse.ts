// Minimal Server-Sent Events writer on a raw Node response.
import type { FastifyReply, FastifyRequest } from 'fastify';

export interface SseChannel {
  send(event: string, data: unknown, id?: number): void;
  onClose(fn: () => void): void;
}

export const HEARTBEAT_MS = 15_000;

export function openSse(req: FastifyRequest, reply: FastifyReply): SseChannel {
  reply.hijack();
  const res = reply.raw;
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  res.write('retry: 2000\n\n');
  const closers: Array<() => void> = [];
  const heartbeat = setInterval(() => send('heartbeat', { t: Date.now() }), HEARTBEAT_MS);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    for (const fn of closers) fn();
  };
  req.raw.on('close', close);
  res.on('close', close);

  function send(event: string, data: unknown, id?: number) {
    if (closed) return;
    const idLine = id === undefined ? '' : `id: ${id}\n`;
    res.write(`${idLine}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }
  return { send, onClose: (fn) => void closers.push(fn) };
}
