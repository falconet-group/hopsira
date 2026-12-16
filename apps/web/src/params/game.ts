import { isGameKey } from '@hopsira/games';

export const match = (param: string) => isGameKey(param);
