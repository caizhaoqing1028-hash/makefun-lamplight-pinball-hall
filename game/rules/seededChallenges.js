import { seededRandom } from '../core/seededRandom.js';

// Seeded challenges: a challenge number from 1 to 999 picks a table and deals a fresh ladder of
// seven missions from that table's own shots, with counts and timers drawn from the seed, plus a
// score to beat. The same number always deals the same challenge, so players can trade numbers.
const NAMES_A = ['STORM', 'IRON', 'MIDNIGHT', 'GILDED', 'SUNKEN', 'COMET', 'EMBER', 'SILENT', 'RAPID', 'HOLLOW', 'CROWN', 'TIDAL'];
const NAMES_B = ['WATCH', 'GAUNTLET', 'RUN', 'VIGIL', 'TRIAL', 'RECKONING', 'PATROL', 'ASCENT', 'RELAY', 'SPIRAL', 'CIRCUIT', 'HUNT'];

export function dealChallenge(seed, tables) {
  const rng = seededRandom(seed * 7919 + 13);
  const table = tables[Math.floor(rng() * tables.length)];
  return {
    seed,
    tableId: table.id,
    name: `#${String(seed).padStart(3, '0')} ${NAMES_A[Math.floor(rng() * NAMES_A.length)]} ${NAMES_B[Math.floor(rng() * NAMES_B.length)]}`,
    rngSeed: Math.floor(rng() * 1e9),
  };
}

// Deal the missions once the table's rule sheet is loaded.
export function dealChallengeSheet(challenge, sheet) {
  const rng = seededRandom(challenge.rngSeed);
  const pool = sheet.missions.slice();
  const missions = [];
  while (missions.length < 7 && pool.length) {
    const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const harder = 1 + missions.length * 0.12;
    missions.push({
      ...m,
      count: Math.max(1, Math.round(m.count * (0.8 + rng() * 0.6) * harder)),
      time: Math.round(m.time * (0.85 + rng() * 0.3)),
      award: Math.round(m.award * harder / 250000) * 250000,
    });
  }
  for (const m of missions) m.desc = m.desc.replace(/\d+/, String(m.count));
  const target = Math.round(missions.reduce((a, m) => a + m.award, 0) * (1.6 + rng()) / 1e6) * 1e6;
  return { ...sheet, missions, target };
}
