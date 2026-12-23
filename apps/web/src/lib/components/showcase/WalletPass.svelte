<script lang="ts">
  // A drawing of the stamp card as an Apple Wallet store-card pass, laid out as docs/spec/09 plans it:
  // logo and header field, strip with the stamps, reward and card code, QR with the code under it.
  // It is a simulation for the landing page: no pass file, signing or Apple account behind it.
  import type { Messages } from '@hopsira/i18n';

  let { m, filled = 5, total = 8, back = false }: { m: Messages; filled?: number; total?: number; back?: boolean } = $props();
  const slots = $derived(Array.from({ length: total }, (_, i) => i));
  const CODE = 'K7Q2MX';

  // A QR-like pattern. It is a picture, not a working code.
  const N = 21;
  function on(x: number, y: number): boolean {
    for (const [fx, fy] of [[0, 0], [14, 0], [0, 14]] as [number, number][]) {
      const dx = x - fx, dy = y - fy;
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
        if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return false;
        return Math.max(Math.abs(dx - 3), Math.abs(dy - 3)) !== 2;
      }
    }
    if (x === 6 || y === 6) return (x + y) % 2 === 0;
    let h = (x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) & 255) < 122;
  }
  const cells: [number, number][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (on(x, y)) cells.push([x, y]);
</script>

<div class="pass" class:back role="img" aria-label="{m.wallet.passAlt}: {filled}/{total}">
  {#if back}
    <dl class="fields" aria-hidden="true">
      {#each m.wallet.back as f (f.label)}
        <div><dt>{f.label}</dt><dd>{f.value}</dd></div>
      {/each}
    </dl>
  {:else}
    <div class="head" aria-hidden="true">
      <img src="/brands/hopsira-logo-reversed.svg" alt="" />
      <div class="f end"><span class="l">{m.wallet.stampsLabel}</span><b>{filled}/{total}</b></div>
    </div>
    <div class="strip" aria-hidden="true">
      {#each slots as i (i)}
        <span class="slot" class:on={i < filled} class:new={i === filled - 1}>
          {#if i < filled}<img src="/brands/hopsira-mark-reversed.svg" alt="" />{/if}
        </span>
      {/each}
    </div>
    <div class="row" aria-hidden="true">
      <div class="f"><span class="l">{m.wallet.rewardLabel}</span><b>{m.wallet.rewardValue}</b></div>
      <div class="f end"><span class="l">{m.wallet.codeLabel}</span><b>{CODE}</b></div>
    </div>
    <div class="qr" aria-hidden="true">
      <svg viewBox="-1 -1 {N + 2} {N + 2}" shape-rendering="crispEdges">
        {#each cells as [x, y] (x * 100 + y)}<rect {x} {y} width="1" height="1" />{/each}
      </svg>
      <span>{CODE}</span>
    </div>
  {/if}
</div>

<style>
  .pass {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: 3.2cqw;
    aspect-ratio: 0.8;
    padding: 5cqw;
    border-radius: 4.5cqw;
    background: #111111;
    color: #fff;
    font-family: -apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif;
    box-shadow: 0 0 0 1px rgb(255 255 255 / 0.08) inset;
    direction: ltr;
  }
  .head,
  .row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 3cqw;
  }
  .head img {
    height: 8cqw;
    width: auto;
  }
  .f {
    display: grid;
    gap: 0.6cqw;
  }
  .f.end {
    text-align: right;
    justify-items: end;
  }
  .l {
    font-size: 3cqw;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: #ff5a20;
  }
  .f b {
    font-size: 5.4cqw;
    font-weight: 500;
  }
  .head .f b {
    font-size: 6.4cqw;
  }
  .strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 2.6cqw 4cqw;
    margin-inline: -5cqw;
    padding: 4cqw 9cqw;
    background: #14143c;
  }
  .slot {
    aspect-ratio: 1;
    border-radius: 50%;
    display: grid;
    place-items: center;
    border: 0.6cqw dashed rgb(255 255 255 / 0.35);
  }
  .slot.on {
    border: 0;
    background: #ff5a20;
  }
  .slot img {
    width: 56%;
  }
  .slot.new {
    animation: land 0.5s cubic-bezier(0.2, 1.4, 0.4, 1) both;
  }
  @keyframes land {
    from {
      scale: 0.2;
    }
  }
  .qr {
    margin: auto auto 0;
    display: grid;
    justify-items: center;
    gap: 1cqw;
    padding: 2.4cqw 2.4cqw 1.6cqw;
    border-radius: 2.4cqw;
    background: #fff;
    color: #111;
    font-size: 3cqw;
    width: 34cqw;
  }
  .qr svg {
    width: 100%;
    fill: #111;
  }
  .fields {
    display: grid;
    gap: 3.4cqw;
    align-content: start;
  }
  .fields div {
    padding-bottom: 3cqw;
    border-bottom: 1px solid rgb(255 255 255 / 0.14);
  }
  dt {
    font-size: 3.2cqw;
    color: #ff5a20;
    font-weight: 600;
  }
  dd {
    margin: 0.8cqw 0 0;
    font-size: 4.2cqw;
    line-height: 1.3;
  }
  @media (prefers-reduced-motion: reduce) {
    .slot.new {
      animation: none;
    }
  }
</style>
