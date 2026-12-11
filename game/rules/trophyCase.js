// Trophies: twelve for every table, sixty in the hall, kept in the browser between visits. Each is
// earned once, the moment its feat happens in a real game (the menu's demo games and the scripted
// scenes earn none), with a gold banner and a fanfare; the menu shows each table's case.
const KEY = 'lamplight-pinball-hall-trophies-v1';
const SIGNATURE_KINDS = new Set(['festival', 'avalanche', 'beam', 'alignment', 'serpent']);

export const TROPHIES = [
  { id: 'mission', badge: 'M1', name: 'FIRST STEP', desc: 'COMPLETE A MISSION', test: (n) => n === 'missionComplete' },
  { id: 'multiball', badge: 'MB', name: 'MULTIBALL', desc: 'START A MULTIBALL', test: (n) => n === 'multiballStart' },
  { id: 'super', badge: 'SJ', name: 'SUPER JACKPOT', desc: 'COLLECT A SUPER JACKPOT', test: (n, p) => n === 'jackpot' && p.super },
  { id: 'wizard', badge: 'WZ', name: 'WIZARD', desc: 'START THE WIZARD MODE', test: (n) => n === 'wizardStart' },
  { id: 'skill', badge: 'SK', name: 'SKILL SHOT', desc: 'MAKE A SKILL SHOT', test: (n, p) => n === 'award' && p.kind === 'skill' },
  { id: 'superSkill', badge: 'S+', name: 'SUPER SKILL', desc: 'MAKE A SUPER SKILL SHOT', test: (n, p) => n === 'award' && p.kind === 'superSkill' },
  { id: 'combo', badge: 'C5', name: 'COMBO MASTER', desc: 'CHAIN A 5-WAY COMBO', test: (n, p) => n === 'combo' && p.count >= 5 },
  { id: 'magna', badge: 'MG', name: 'SAVED!', desc: 'CATCH A BALL WITH THE MAGNA-SAVE', test: (n) => n === 'magnaCatch' },
  { id: 'mystery', badge: '?', name: 'MYSTERY', desc: 'COLLECT A MYSTERY AWARD', test: (n, p) => n === 'award' && p.kind === 'mystery' },
  { id: 'video', badge: 'VM', name: 'VIDEO STAR', desc: 'SCORE 2,000,000 IN VIDEO MODE', test: (n, p) => n === 'videoEnd' && p.score >= 2000000 },
  { id: 'signature', badge: '★', name: 'SIGNATURE', desc: "COMPLETE THE TABLE'S OWN RULE", test: (n, p) => n === 'award' && SIGNATURE_KINDS.has(p.kind) },
  { id: 'score', badge: '50', name: '50 MILLION', desc: 'SCORE 50,000,000 IN ONE GAME', test: (n, p, st) => n === 'score' && st.score >= 50000000 },
];

function load() {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function trophiesFor(tableId) {
  return load()[tableId] ?? {};
}

export function createTrophyCase(session, tableId) {
  const st = session.state;
  st.trophies = { earned: { ...trophiesFor(tableId) }, fresh: [] };
  const signatureName = () => session.rules?.signature?.hud?.().title ?? 'SIGNATURE';
  const box = {
    enabled: !session.demo,
    onEvent(name, p) {
      if (!box.enabled) return;
      for (const t of TROPHIES) {
        if (st.trophies.earned[t.id] || !t.test(name, p ?? {}, st)) continue;
        st.trophies.earned[t.id] = 1;
        st.trophies.fresh.push(t.id);
        const all = load();
        all[tableId] = { ...(all[tableId] ?? {}), [t.id]: 1 };
        try { globalThis.localStorage?.setItem(KEY, JSON.stringify(all)); } catch { /* storage refused: this visit only */ }
        session.banner(`TROPHY: ${t.id === 'signature' ? signatureName() : t.name}`, t.desc, 'gold');
        session.emit('trophy', { id: t.id });
      }
    },
  };
  return box;
}
