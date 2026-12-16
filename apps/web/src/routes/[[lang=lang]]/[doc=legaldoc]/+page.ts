import type { PageLoad } from './$types';
import type { LegalDoc } from '$lib/legal/docs';

export const load: PageLoad = ({ params }) => ({ doc: params.doc as LegalDoc });
