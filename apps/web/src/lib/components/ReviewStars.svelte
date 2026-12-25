<!-- Five gold stars inside the "Review us on Google" button. Decoration only: the button's label says what it does. -->
<span class="stars" aria-hidden="true">
  {#each [0, 1, 2, 3, 4] as i (i)}
    <svg viewBox="0 0 24 24"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3l-6 3.3 1.3-6.7-5-4.7 6.8-.8z" /></svg>
  {/each}
</span>

<style>
  .stars {
    display: flex;
    gap: 2px;
  }
  svg {
    width: 16px;
    height: 16px;
    fill: #ffd23f;
    stroke: #b86e00;
    stroke-width: 0.9;
    stroke-linejoin: round;
  }
</style>
