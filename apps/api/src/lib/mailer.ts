// Outgoing e-mail. With SMTP_HOST set, messages go out over SMTP. Without it (this PC, tests)
// each message is written as an .eml file to the outbox folder, so nothing is sent by accident
// and the result can be opened and read.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import nodemailer from 'nodemailer';

export interface Mail {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  attachments?: { filename: string; content: string; contentType: string }[];
}

export interface Mailer {
  /** `smtp` really sends; `outbox` only writes a file. */
  kind: 'smtp' | 'outbox' | 'memory';
  send(mail: Mail): Promise<void>;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

export function smtpMailer(cfg: SmtpConfig): Mailer {
  const transport = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass ?? '' } : undefined,
  });
  return {
    kind: 'smtp',
    async send(mail) {
      await transport.sendMail({ from: cfg.from, ...mail });
    },
  };
}

export function outboxMailer(dir: string, from: string): Mailer {
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
  let n = 0;
  return {
    kind: 'outbox',
    async send(mail) {
      const info = await transport.sendMail({ from, ...mail });
      await mkdir(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      await writeFile(join(dir, `${stamp}-${++n}.eml`), info.message as Buffer);
    },
  };
}

/** Keeps messages in memory: tests read `sent`. */
export function memoryMailer(): Mailer & { sent: Mail[]; failWith: Error | null } {
  const m = {
    kind: 'memory' as const,
    sent: [] as Mail[],
    failWith: null as Error | null,
    async send(mail: Mail) {
      if (m.failWith) throw m.failWith;
      m.sent.push(mail);
    },
  };
  return m;
}
