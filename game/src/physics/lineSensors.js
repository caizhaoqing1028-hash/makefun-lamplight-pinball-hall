// Switches that lie across a lane: did the ball's centre cross segment ab during this substep?
export function segmentCrossed(px, py, x, y, a, b) {
  const [ax, ay] = a;
  const [bx, by] = b;
  const side0 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const side1 = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  if ((side0 > 0) === (side1 > 0)) return false;
  // Where along ab the crossing happened, from the ball path's own side test.
  const s0 = (x - px) * (ay - py) - (y - py) * (ax - px);
  const s1 = (x - px) * (by - py) - (y - py) * (bx - px);
  return (s0 > 0) !== (s1 > 0);
}
