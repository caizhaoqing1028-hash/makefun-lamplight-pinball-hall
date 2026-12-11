import { theme as abyssalLighthouse } from './abyssalLighthouse/theme.js';
import { theme as brassObservatory } from './brassObservatory/theme.js';
import { theme as jadeSerpentTemple } from './jadeSerpentTemple/theme.js';
import { loadTableArt } from './tableArt.js';

// The three tables of the hall, in the order the menu shows them.
export const TABLES = [
  { id: 'abyssalLighthouse', theme: abyssalLighthouse, images: () => loadTableArt('abyssalLighthouse') },
  { id: 'brassObservatory', theme: brassObservatory, images: () => loadTableArt('brassObservatory') },
  { id: 'jadeSerpentTemple', theme: jadeSerpentTemple, images: () => loadTableArt('jadeSerpentTemple') },
];
