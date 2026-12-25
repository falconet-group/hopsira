<script lang="ts">
  import { dirOf } from '@hopsira/i18n';

  let { data, children } = $props();

  // The server writes lang and dir into the first page only; switching language in place must
  // update them too, or Arabic stays laid out left to right.
  $effect(() => {
    document.documentElement.lang = data.locale;
    document.documentElement.dir = dirOf(data.locale);
  });
</script>

{@render children()}
