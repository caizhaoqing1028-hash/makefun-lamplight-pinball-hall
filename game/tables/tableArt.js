// The rendered art of each table (art/renderTable.py makes it from the table's layout.json):
// the hardware layer under the balls and the clear ramps above them. A table without its files
// falls back to the canvas-drawn parts, so the game never depends on them to run.
const cache = new Map();

function image(path) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = new URL(path, import.meta.url).href;
  });
}

export function loadTableArt(id) {
  if (!cache.has(id)) {
    cache.set(id, Promise.all([
      image(`../assets/${id}/hardware.webp`),
      image(`../assets/${id}/ramps.webp`),
      image(`../assets/${id}/backglass.webp`),
    ]).then(([hardware, ramps, backglass]) => ({ hardware, ramps, backglass })));
  }
  return cache.get(id);
}
