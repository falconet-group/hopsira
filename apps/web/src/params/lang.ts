import type { ParamMatcher } from '@sveltejs/kit';

/** Turkish lives at the root; the other languages under a prefix. */
export const match: ParamMatcher = (p) => ['en', 'ar', 'ru', 'de'].includes(p);
