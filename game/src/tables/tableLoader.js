// Loads a table's single layout file (the same data the Blender art script reads), merges in the
// shared cabinet it includes, and loads its rule sheet (missions, lock, wizard mode).
const cache = new Map();

async function getJson(path) {
  if (!cache.has(path)) cache.set(path, fetch(new URL(path, import.meta.url)).then((r) => r.json()));
  return cache.get(path);
}

export async function loadTable(id) {
  const own = await getJson(`./${id}/layout.json`);
  const sheet = await getJson(`./${id}/missions.json`);
  const layout = own.include ? mergeLayouts(await getJson(`./${own.include}.json`), own) : own;
  return { layout, sheet };
}

export function mergeLayouts(base, own) {
  const out = { ...base, ...own };
  for (const key of Object.keys(base)) {
    if (Array.isArray(base[key]) && Array.isArray(own[key])) out[key] = [...base[key], ...own[key]];
  }
  return out;
}
