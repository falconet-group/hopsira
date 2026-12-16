<script lang="ts" module>
  // The ten card pictures: brand shapes in Hop Orange and navy (spec 11 §5: the venue's own
  // product photos once venues can upload them, brand shapes until then). Every shape differs in
  // outline, not only in colour, so the pairs can be told apart without seeing colour.
  const star = Array.from({ length: 10 }, (_, k) => {
    const a = ((-90 + k * 36) * Math.PI) / 180;
    const r = k % 2 ? 17 : 40;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(53 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

  type Shape = { tag: 'circle' | 'rect' | 'path' | 'polygon'; attrs: Record<string, string | number>; stroke?: boolean };
  export const SHAPES: Shape[] = [
    { tag: 'circle', attrs: { cx: 50, cy: 50, r: 32 } },
    { tag: 'rect', attrs: { x: 20, y: 20, width: 60, height: 60, rx: 8 } },
    { tag: 'path', attrs: { d: 'M50 15 L87 80 H13 Z' } },
    { tag: 'path', attrs: { d: 'M50 10 L88 50 L50 90 L12 50 Z' } },
    { tag: 'polygon', attrs: { points: star } },
    { tag: 'path', attrs: { d: 'M50 86 C22 66 12 50 12 36 A19 19 0 0 1 50 26 A19 19 0 0 1 88 36 C88 50 78 66 50 86 Z' } },
    { tag: 'polygon', attrs: { points: '50,13 83,32 83,68 50,87 17,68 17,32' } },
    { tag: 'circle', attrs: { cx: 50, cy: 50, r: 28 }, stroke: true },
    { tag: 'path', attrs: { d: 'M39 14 H61 V39 H86 V61 H61 V86 H39 V61 H14 V39 H39 Z' } },
    // Crescent: a wide outer arc between the two tips, and a flatter inner one back.
    { tag: 'path', attrs: { d: 'M60 16 A36 36 0 1 0 60 84 A40 40 0 0 1 60 16 Z' } },
  ];
</script>

<script lang="ts">
  let { face }: { face: number } = $props();
  const shape = $derived(SHAPES[face] ?? SHAPES[0]!);
  // Odd shapes navy, even ones orange: neighbours in the list look different twice over.
  const color = $derived(face % 2 ? 'var(--ink)' : 'var(--orange)');
</script>

<svg viewBox="0 0 100 100" aria-hidden="true">
  <svelte:element
    this={shape.tag}
    xmlns="http://www.w3.org/2000/svg"
    {...shape.attrs}
    fill={shape.stroke ? 'none' : color}
    stroke={shape.stroke ? color : 'none'}
    stroke-width={shape.stroke ? 14 : 0}
  />
</svg>

<style>
  svg {
    display: block;
    width: 62%;
    height: 62%;
    overflow: visible;
  }
</style>
