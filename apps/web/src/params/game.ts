import { isGameKey } from '@hopsira/games/registry';

export const match = (param: string) => isGameKey(param);
