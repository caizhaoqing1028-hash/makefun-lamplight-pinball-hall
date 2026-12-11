import { createKoiLanternFestival } from './koiLanternFestival.js';
import { createAvalancheHurryUp } from './avalancheHurryUp.js';
import { createSerpentFigureEight } from './serpentFigureEight.js';
import { createBeamSweep } from './lighthouseBeamSweep.js';
import { createOrreryAlignment } from './orreryAlignment.js';

// Every table has a signature rule of its own, named in its rule sheet, so each table plays
// differently, not only looks different.
const SIGNATURES = {
  beamSweep: createBeamSweep,
  orreryAlignment: createOrreryAlignment,
  serpentFigureEight: createSerpentFigureEight,
  koiLanternFestival: createKoiLanternFestival,
  avalancheHurryUp: createAvalancheHurryUp,
};

export function createSignature(session, scoring, name) {
  const make = SIGNATURES[name];
  return make ? make(session, scoring) : null;
}

export function registerSignature(name, make) {
  SIGNATURES[name] = make;
}
