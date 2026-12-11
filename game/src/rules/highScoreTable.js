// The hall's high score tables: the top five scores of each table, with initials, kept in the
// browser's localStorage so they survive a reload. Seeds the table with house scores to beat.
const KEY = 'lamplight-pinball-hall-scores-v1';
const HOUSE = [
  ['LHK', 42000000], ['ANG', 25000000], ['TID', 12500000], ['SEA', 6000000], ['BEL', 2500000],
];

function loadAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function highScores(tableId) {
  const all = loadAll();
  return all[tableId] ?? HOUSE.map(([name, score]) => ({ name, score, house: true }));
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
