<script lang="ts">
  // The soft glass dot that replaces the arrow on the landing page, as in the reference design.
  // It trails the pointer slightly, swells over anything clickable and dips on a press.
  // Only for a mouse or trackpad; touch screens and form fields keep the system behaviour.
  import { onMount } from 'svelte';

  let dot: HTMLElement;
  let shown = $state(false);
  let over = $state(false);
  let down = $state(false);

  onMount(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    root.classList.add('soft-cursor');
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const tick = () => {
      const k = calm ? 1 : 0.22;
      x += (tx - x) * k;
      y += (ty - y) * k;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        x = tx;
        y = ty;
        shown = true;
      }
      const t = e.target as Element | null;
      // Typing fields keep the text cursor; the dot steps aside there.
      root.classList.toggle('soft-cursor-off', !!t?.closest('input, textarea, select'));
      over = !!t?.closest('a, button, summary, label, [role="button"], [data-hot]');
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const press = () => (down = true);
    const lift = () => (down = false);
    const leave = () => (shown = false);
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', press, { passive: true });
    addEventListener('pointerup', lift, { passive: true });
    root.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', press);
      removeEventListener('pointerup', lift);
      root.removeEventListener('pointerleave', leave);
      root.classList.remove('soft-cursor', 'soft-cursor-off');
    };
  });
</script>

<div class="cursor" class:shown class:over class:down bind:this={dot} aria-hidden="true"><i></i></div>

<style>
  :global(html.soft-cursor:not(.soft-cursor-off)),
  :global(html.soft-cursor:not(.soft-cursor-off) *) {
    cursor: none !important;
  }
  .cursor {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 300;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.25s;
  }
  .cursor.shown {
    opacity: 1;
  }
  :global(html.soft-cursor-off) .cursor {
    opacity: 0;
  }
  i {
    display: block;
    width: 34px;
    height: 34px;
    margin: -17px 0 0 -17px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.95), rgb(236 236 244 / 0.7));
    border: 1px solid rgb(255 255 255 / 0.9);
    box-shadow:
      0 6px 18px rgb(20 20 60 / 0.18),
      inset 0 -3px 6px rgb(20 20 60 / 0.06);
    backdrop-filter: blur(3px);
    transition:
      scale 0.3s cubic-bezier(0.3, 1.5, 0.5, 1),
      background 0.25s,
      border-color 0.25s;
  }
  .over i {
    scale: 1.55;
    background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), rgb(255 90 32 / 0.22));
    border-color: rgb(255 90 32 / 0.55);
  }
  .down i {
    scale: 0.8;
  }
</style>
