// A refresh of a site page starts at the top (founder, 25 December 2026). Loaded in the head, before
// the browser or SvelteKit puts the old scroll position back. Back and forward still return to
// where the visitor was. Guest and staff pages (/v, /demo) are left alone.
(function () {
  if (/^\/(v|demo)\//.test(location.pathname)) return;
  var nav = performance.getEntriesByType('navigation')[0];
  if (!nav || nav.type !== 'reload') return;
  history.scrollRestoration = 'manual';
  try {
    sessionStorage.removeItem('sveltekit:scroll');
  } catch (e) {
    /* storage blocked */
  }
  // Chrome decides to restore before this script runs, and jumps down around the load event. Undo that
  // jump until shortly after loading, or until the visitor scrolls themselves.
  var inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  function toTop() {
    if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' });
  }
  function stop() {
    removeEventListener('scroll', toTop);
    inputs.forEach(function (t) {
      removeEventListener(t, stop, true);
    });
  }
  addEventListener('scroll', toTop);
  inputs.forEach(function (t) {
    addEventListener(t, stop, { capture: true, passive: true });
  });
  addEventListener('load', function () {
    setTimeout(stop, 1000);
  });
  // Otherwise /#pricing would jump back down to the prices.
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
})();
