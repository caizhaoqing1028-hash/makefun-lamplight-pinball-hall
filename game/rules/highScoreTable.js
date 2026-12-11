// The hall's high score tables: the top five scores of each table, with initials, kept in the
// browser's localStorage so they survive a reload. Seeds the table with house scores to beat.
const KEY = 'lamplight-pinball-hall-scores-v1';
// Each table's own house scores, signed with initials from its theme.
const HOUSE = {
  abyssalLighthouse: [['LHK', 42000000], ['ANG', 25000000], ['TID', 12500000], ['SEA', 6000000], ['BEL', 2500000]],
  brassObservatory: [['AST', 38000000], ['ORB', 22500000], ['COM', 11000000], ['GRS', 5500000], ['LEN', 2200000]],
  jadeSerpentTemple: [['JAD', 45000000], ['SRP', 27000000], ['GNG', 13500000], ['MSK', 6500000], ['FIR', 2800000]],
  koiLanternGarden: [['KOI', 40000000], ['LTN', 24000000], ['MOO', 12000000], ['LIL', 6000000], ['CHM', 2400000]],
  auroraGlacier: [['AUR', 36000000], ['YTI', 21000000], ['ICE', 10500000], ['SUM', 5200000], ['SLD', 2100000]],
};
const HOUSE_DEFAULT = HOUSE.abyssalLighthouse;

function loadAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function highScores(tableId) {
  const all = loadAll();
  return all[tableId] ?? (HOUSE[tableId] ?? HOUSE_DEFAULT).map(([name, score]) => ({ name, score, house: true }));
}

export function qualifies(tableId, score) {
  const list = highScores(tableId);
  return score > 0 && (list.length < 5 || score > list[list.length - 1].score);
}

export function saveHighScore(tableId, name, score) {
  const all = loadAll();
  const list = highScores(tableId).concat([{ name, score, date: new Date().toISOString().slice(0, 10) }]);
  list.sort((a, b) => b.score - a.score);
  all[tableId] = list.slice(0, 5);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private windows may refuse storage; the scores then last for this visit only.
  }
  return all[tableId];
}
