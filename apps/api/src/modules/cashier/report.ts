// The monthly order report: built from the saved daily totals, stored as generated, and
// e-mailed to the cafe owner with a copy to Hopsira. The job looks once an hour for cafes whose
// last month has no report yet, so a server that was off on the 1st still sends it later.
import { and, desc, eq } from 'drizzle-orm';
import type { MonthReport } from '@hopsira/contracts';
import { venueMonthReport, type Db } from '@hopsira/db';
import { businessDayOf, daysOfMonth, monthOf, previousMonth } from '../../lib/business-day.ts';
import type { Mail, Mailer } from '../../lib/mailer.ts';
import type { VenueRow } from '../venue/service.ts';
import type { DayRow, DayStats } from './stats.ts';

export type ReportRow = typeof venueMonthReport.$inferSelect;

const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const monthLabel = (month: string) => `${MONTHS_TR[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
const hh = (h: number) => `${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00`;
export const waitText = (seconds: number | null) =>
  seconds === null ? '—' : `${Math.floor(seconds / 60)} dk ${String(seconds % 60).padStart(2, '0')} sn`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

export function buildReport(venue: Pick<VenueRow, 'slug' | 'name'>, month: string, rows: DayRow[]): MonthReport {
  const byDay = new Map(rows.map((r) => [r.businessDay, r]));
  const hourly = Array.from({ length: 24 }, () => 0);
  let total = 0;
  let manual = 0;
  let printer = 0;
  let ready = 0;
  let wait = 0;
  for (const r of rows) {
    total += r.orders;
    manual += r.manual;
    printer += r.printer;
    ready += r.readyCount;
    wait += r.waitSeconds;
    r.hourly.forEach((n, h) => (hourly[h] = (hourly[h] ?? 0) + n));
  }
  return {
    month,
    venue: { slug: venue.slug, name: venue.name ?? venue.slug },
    totalOrders: total,
    manual,
    printer,
    daysWithOrders: rows.filter((r) => r.orders > 0).length,
    avgWaitSeconds: ready > 0 ? Math.round(wait / ready) : null,
    days: daysOfMonth(month).map((d) => {
      const r = byDay.get(d);
      return {
        businessDay: d,
        orders: r?.orders ?? 0,
        avgWaitSeconds: r && r.readyCount > 0 ? Math.round(r.waitSeconds / r.readyCount) : null,
      };
    }),
    hourly,
    busiestHours: hourly
      .map((orders, hour) => ({ hour, orders }))
      .filter((x) => x.orders > 0)
      .sort((a, b) => b.orders - a.orders || a.hour - b.hour)
      .slice(0, 3),
  };
}

/** Semicolon-separated with a BOM, so Excel in Turkish opens it in columns. */
export function reportCsv(r: MonthReport): string {
  const lines = ['Tarih;Sipariş;Ortalama bekleme (sn)'];
  for (const d of r.days) lines.push(`${d.businessDay};${d.orders};${d.avgWaitSeconds ?? ''}`);
  lines.push(`Toplam;${r.totalOrders};${r.avgWaitSeconds ?? ''}`, '', 'Saat;Sipariş');
  r.hourly.forEach((n, h) => lines.push(`${String(h).padStart(2, '0')}:00;${n}`));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function reportMail(r: MonthReport, to: string[]): Mail {
  const label = monthLabel(r.month);
  const busiest = r.busiestHours.length ? r.busiestHours.map((b) => `${hh(b.hour)} (${b.orders})`).join(', ') : '—';
  const summary: [string, string][] = [
    ['Toplam sipariş', String(r.totalOrders)],
    ['Sipariş alınan gün', String(r.daysWithOrders)],
    ['Ortalama bekleme', waitText(r.avgWaitSeconds)],
    ['En yoğun saatler', busiest],
  ];
  const dayLines = r.days.map((d) => `${d.businessDay}  ${String(d.orders).padStart(5)}  ${waitText(d.avgWaitSeconds)}`);
  const text = [
    `${r.venue.name} · ${label} sipariş raporu`,
    '',
    ...summary.map(([k, v]) => `${k}: ${v}`),
    '',
    'Gün gün (tarih, sipariş, ortalama bekleme):',
    ...dayLines,
    '',
    'Günlük döküm ekteki CSV dosyasında da var.',
    'Hopsira',
  ].join('\n');
  const td = 'padding:6px 12px;border-bottom:1px solid #E9E6DF';
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#F7F6F2;font-family:Manrope,Arial,sans-serif;color:#111111">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="font-size:22px;font-weight:800;margin:0 0 4px">hopsira</p>
<h1 style="font-size:20px;margin:0 0 16px">${esc(r.venue.name)} · ${label} sipariş raporu</h1>
<p style="font-size:44px;font-weight:800;color:#C93C0B;margin:0">${r.totalOrders}</p>
<p style="margin:0 0 16px;color:#6B6B66">toplam sipariş</p>
<table style="border-collapse:collapse;width:100%;background:#fff;border-radius:12px">
${summary.slice(1).map(([k, v]) => `<tr><td style="${td}">${k}</td><td style="${td};text-align:right"><b>${esc(v)}</b></td></tr>`).join('\n')}
</table>
<h2 style="font-size:16px;margin:24px 0 8px">Gün gün</h2>
<table style="border-collapse:collapse;width:100%;background:#fff;border-radius:12px;font-size:14px">
<tr><th style="${td};text-align:left">Tarih</th><th style="${td};text-align:right">Sipariş</th><th style="${td};text-align:right">Ort. bekleme</th></tr>
${r.days.map((d) => `<tr><td style="${td}">${d.businessDay}</td><td style="${td};text-align:right">${d.orders}</td><td style="${td};text-align:right">${waitText(d.avgWaitSeconds)}</td></tr>`).join('\n')}
</table>
<p style="color:#6B6B66;font-size:13px;margin-top:16px">Günlük döküm ekteki CSV dosyasında da var.</p>
</div></body></html>`;
  return {
    to,
    subject: `${r.venue.name}: ${label} sipariş raporu (${r.totalOrders} sipariş)`,
    text,
    html,
    attachments: [{ filename: `hopsira-${r.venue.slug}-${r.month}.csv`, content: reportCsv(r), contentType: 'text/csv; charset=utf-8' }],
  };
}

export class MonthlyReports {
  constructor(
    private db: Db,
    private stats: DayStats,
    private mailer: Mailer,
    /** Hopsira's own address: gets a copy of every report. */
    private copyTo: string | null,
    private now: () => number = Date.now,
  ) {}

  /** The report for a month from the saved daily totals; nothing is stored or sent. */
  async build(venue: VenueRow, month: string): Promise<MonthReport> {
    return buildReport(venue, month, await this.stats.range(venue.id, `${month}-01`, `${month}-31`));
  }

  private async stored(venueId: string, month: string): Promise<ReportRow | null> {
    const [row] = await this.db
      .select()
      .from(venueMonthReport)
      .where(and(eq(venueMonthReport.venueId, venueId), eq(venueMonthReport.month, month)))
      .limit(1);
    return row ?? null;
  }

  list(venueId: string): Promise<ReportRow[]> {
    return this.db.select().from(venueMonthReport).where(eq(venueMonthReport.venueId, venueId)).orderBy(desc(venueMonthReport.month)).limit(36);
  }

  /** Generate, store and e-mail one month's report. A month already sent is sent again only with `force`. */
  async run(venue: VenueRow, month: string, force = false) {
    const before = await this.stored(venue.id, month);
    if (before?.sentAt && !force) return { report: before.data as MonthReport, sent: false, sentTo: before.sentTo, error: null };
    const report = await this.build(venue, month);
    const to = [...new Set([venue.ownerEmail, this.copyTo].filter((x): x is string => Boolean(x)))];
    let error: string | null = null;
    let sent = false;
    if (to.length === 0) error = 'no_recipient';
    else {
      try {
        await this.mailer.send(reportMail(report, to));
        sent = true;
      } catch (e) {
        error = e instanceof Error ? e.message.slice(0, 300) : 'send_failed';
      }
    }
    const values = {
      data: report,
      sentAt: sent ? new Date() : null,
      sentTo: sent ? `${to.join(', ')}${this.mailer.kind === 'smtp' ? '' : ` (${this.mailer.kind})`}` : null,
      sendError: error,
    };
    await this.db
      .insert(venueMonthReport)
      .values({ venueId: venue.id, month, ...values })
      .onConflictDoUpdate({ target: [venueMonthReport.venueId, venueMonthReport.month], set: values });
    return { report, sent, sentTo: values.sentTo, error };
  }

  /** For every cafe: if last month (by the cafe's own business day) has no sent report, run it.
   *  A failed send is tried again on the next pass. */
  async runDue(): Promise<{ slug: string; month: string; sent: boolean; error: string | null }[]> {
    const done = [];
    for (const venue of await this.stats.cafes()) {
      const month = previousMonth(monthOf(businessDayOf(this.now(), venue.timezone, venue.dayCutoffMinutes)));
      // A cafe created this month has no last month to report.
      if (monthOf(businessDayOf(venue.createdAt.getTime(), venue.timezone, venue.dayCutoffMinutes)) > month) continue;
      const before = await this.stored(venue.id, month);
      if (before?.sentAt || before?.sendError === 'no_recipient') continue;
      const r = await this.run(venue, month);
      done.push({ slug: venue.slug, month, sent: r.sent, error: r.error });
    }
    return done;
  }
}
