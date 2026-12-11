import { theme as abyssalLighthouse } from './abyssalLighthouse/theme.js';
import { theme as brassObservatory } from './brassObservatory/theme.js';
import { theme as jadeSerpentTemple } from './jadeSerpentTemple/theme.js';
import { theme as koiLanternGarden } from './koiLanternGarden/theme.js';
import { theme as auroraGlacier } from './auroraGlacier/theme.js';
import { loadTableArt } from './tableArt.js';

// The five tables of the hall, in the order the menu shows them. Each plays by its own
// signature rule (missions.json "signature") on top of the shared rule sheet.
export const TABLES = [
  { id: 'abyssalLighthouse', theme: abyssalLighthouse, images: () => loadTableArt('abyssalLighthouse') },
  { id: 'brassObservatory', theme: brassObservatory, images: () => loadTableArt('brassObservatory') },
  { id: 'jadeSerpentTemple', theme: jadeSerpentTemple, images: () => loadTableArt('jadeSerpentTemple') },
  { id: 'koiLanternGarden', theme: koiLanternGarden, images: () => loadTableArt('koiLanternGarden') },
  { id: 'auroraGlacier', theme: auroraGlacier, images: () => loadTableArt('auroraGlacier') },
];
