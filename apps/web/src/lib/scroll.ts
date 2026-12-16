// Scroll feel for the landing page: a gliding wheel scroll (Lenis) and scroll-linked values
// that CSS turns into movement. Without JavaScript nothing here runs
// and every element sits in its finished place.
import type Lenis from 'lenis';

// The founders decided (16 Dec 2026) that the site animates for everyone, including visitors whose
// device asks for reduced motion. To honour that setting again, return the media query here.
const reduced = () => false;
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

let lenis: Lenis | null = null;

/** Starts the glide. Touch scrolling stays native, which is already smooth. */
export async function startSmoothScroll(): Promise<() => void> {
  if (reduced()) return () => {};
  const { default: LenisCtor } = await import('lenis');
  lenis = new LenisCtor({ autoRaf: true, lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: -76 } });
  return () => {
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.1 });
  else scrollTo({ top: y, behavior: reduced() ? 'auto' : 'smooth' });
}

/** Distance from the top of the document, ignoring transforms (so our own movement cannot feed back). */
export function docTop(node: HTMLElement) {
  let y = 0;
  for (let n: HTMLElement | null = node; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

type Item = { node: HTMLElement; top: number; height: number; last: string; onProgress?: (p: number) => void };
const items = new Set<Item>();
let raf = 0;
let ro: ResizeObserver | undefined;

function measure() {
  for (const it of items) {
    it.top = docTop(it.node);
    it.height = it.node.offsetHeight;
  }
  schedule();
}

function update() {
  raf = 0;
  const y = scrollY;
  const vh = innerHeight;
  for (const it of items) {
    const rel = it.top - y;
    // --in: 0 as the top edge enters the screen, 1 once it has travelled 55% of the way up.
    const enter = clamp((vh - rel) / (vh * 0.55));
    // --out: 0 until the top edge reaches the top of the screen, 1 when the element has left.
    const exit = clamp(-rel / it.height);
    // --pin: progress through an element taller than the screen (pinned scenes).
    const pin = clamp(-rel / Math.max(1, it.height - vh));
    const key = `${enter.toFixed(3)}|${exit.toFixed(3)}|${pin.toFixed(3)}`;
    if (key === it.last) continue;
    it.last = key;
    it.node.style.setProperty('--in', enter.toFixed(3));
    it.node.style.setProperty('--out', exit.toFixed(3));
    it.onProgress?.(pin);
  }
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(update);
}

/** Keeps `--in` and `--out` on the element in step with the scroll position. */
export function scrub(node: HTMLElement, opts: { onProgress?: (p: number) => void } = {}) {
  if (reduced()) return;
  const item: Item = { node, top: 0, height: 1, last: '', onProgress: opts.onProgress };
  if (items.size === 0) {
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', measure);
    ro = new ResizeObserver(measure);
    ro.observe(document.body);
  }
  items.add(item);
  measure();
  return {
    destroy() {
      items.delete(item);
      node.style.removeProperty('--in');
      node.style.removeProperty('--out');
      if (items.size === 0) {
        removeEventListener('scroll', schedule);
        removeEventListener('resize', measure);
        ro?.disconnect();
      }
    },
  };
}
