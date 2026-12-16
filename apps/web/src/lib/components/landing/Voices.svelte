<script lang="ts">
  // Where reviews from venues will go. Hopsira has no customers yet, so these are empty,
  // clearly marked placeholders: no names, no quotes, no faces are invented.
  import type { Messages } from '@hopsira/i18n';
  import { reveal } from '$lib/motion';

  let { m }: { m: Messages } = $props();
</script>

<section class="voices wrap">
  <h2 use:reveal><span class="draw">{m.voices.title}</span></h2>
  <p class="note">{m.voices.note}</p>
  <ul>
    {#each [0, 1, 2] as i (i)}
      <li class="lift" use:reveal={{ delay: i * 120 }} data-testid="voice-placeholder">
        <span class="pill badge">{m.voices.badge}</span>
        <p class="q">{m.voices.text}</p>
        <div class="who">
          <span class="ava" aria-hidden="true"></span>
          <span><b>{m.voices.name}</b><small>{m.voices.role}</small></span>
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  .voices {
    display: grid;
    gap: var(--s4);
    padding-block: var(--s7);
  }
  h2 {
    font-size: clamp(30px, 4.4vw, 52px);
    font-weight: 600;
    letter-spacing: -0.04em;
    justify-self: start;
  }
  .note {
    color: var(--grey);
    max-width: 60ch;
  }
  ul {
    list-style: none;
    margin: var(--s3) 0 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--s4);
  }
  li {
    display: grid;
    gap: var(--s4);
    align-content: space-between;
    justify-items: start;
    min-height: 220px;
    padding: var(--s5);
    border-radius: 28px;
    border: 2px dashed rgb(20 20 60 / 0.18);
    background: var(--white);
  }
  .badge {
    background: var(--stone);
    font-size: 12px;
    padding: 3px 10px;
  }
  .q {
    color: var(--grey);
    font-size: 17px;
  }
  .who {
    display: flex;
    align-items: center;
    gap: var(--s3);
    color: var(--grey);
  }
  .who span:last-child {
    display: grid;
  }
  .who b {
    font-weight: var(--w-label);
  }
  small {
    font-size: 13px;
  }
  .ava {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 2px dashed rgb(20 20 60 / 0.18);
  }
  /* Narrow screens: a row to swipe through, one card at a time. */
  @media (max-width: 800px) {
    ul {
      grid-template-columns: none;
      grid-auto-flow: column;
      grid-auto-columns: min(82%, 320px);
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      padding-bottom: var(--s3);
      margin-inline: calc(-1 * var(--gutter, 16px));
      padding-inline: var(--gutter, 16px);
      scrollbar-width: none;
    }
    li {
      scroll-snap-align: center;
    }
  }
</style>
