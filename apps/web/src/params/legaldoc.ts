import type { ParamMatcher } from '@sveltejs/kit';

export const match: ParamMatcher = (p) => ['kvkk', 'privacy', 'cookies', 'terms'].includes(p);
