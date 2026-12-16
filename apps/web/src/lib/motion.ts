// Scroll-triggered motion for the landing page. Without JavaScript nothing is hidden.

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Holds an element back (class `pre`) until it scrolls into view, then adds `in`. */
export function reveal(node: HTMLElement, opts: { delay?: number } = {}) {
  if (reduced() || typeof IntersectionObserver === 'undefined') return;
  // Already on screen at load: leave it alone, so nothing flashes away and back.
  if (node.getBoundingClientRect().top < innerHeight * 0.92) return;
  if (opts.delay) node.style.setProperty('--d', `${opts.delay}ms`);
  node.classList.add('pre');
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        node.classList.add('in');
        io.disconnect();
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

/** Counts from `from` to the number already in the element, once, when it scrolls into view. */
export function count(node: HTMLElement, opts: { from: number; ms?: number }) {
  const to = Number(node.textContent);
  if (reduced() || typeof IntersectionObserver === 'undefined' || !Number.isFinite(to)) return;
  const ms = opts.ms ?? 1400;
  let raf = 0;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = String(Math.round(opts.from + (to - opts.from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    node.textContent = String(opts.from);
    raf = requestAnimationFrame(step);
  });
  io.observe(node);
  return {
    destroy() {
      io.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}
