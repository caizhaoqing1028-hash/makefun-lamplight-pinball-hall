// Drop target banks: each target is a solid face until it is struck, then it drops below the
// playfield and lets the ball through. Knocking down the whole bank is a goal of its own; the
// rules reset the bank (raise every target) when they choose to.
const MIN_HIT = 70;

export function buildDropTargetBanks(session) {
  const banks = [];
  for (const def of session.layout.dropBanks ?? []) {
    const bank = { id: def.id, name: def.name, targets: [], completions: 0, resetIn: 0 };
    def.targets.forEach((t, index) => {
      const target = { index, a: t.a, b: t.b, down: false, flash: 0, shape: null };
      target.shape = session.world.addSegment(t.a[0], t.a[1], t.b[0], t.b[1], {
        r: 4, mat: 'target', tag: 'drop',
        onHit(ball, nx, ny, speed) {
          if (target.down || speed < MIN_HIT) return;
          target.down = true;
          target.flash = 1;
          target.shape.enabled = false;
          session.emit('drop', { bank: bank.id, index, x: (t.a[0] + t.b[0]) / 2, y: t.a[1], ball });
          if (bank.targets.every((x) => x.down)) {
            bank.completions++;
            bank.resetIn = 1.4;
            session.emit('bankComplete', { bank: bank.id, name: bank.name, completions: bank.completions });
          }
        },
      });
      bank.targets.push(target);
    });
    banks.push(bank);
  }

  function resetBank(bank) {
    for (const t of bank.targets) {
      t.down = false;
      t.shape.enabled = true;
    }
  }

  return {
    banks,
    resetBank,
    downCount(id) {
      const bank = banks.find((b) => b.id === id);
      return bank ? bank.targets.filter((t) => t.down).length : 0;
    },
    update(dt) {
      for (const bank of banks) {
        for (const t of bank.targets) t.flash = Math.max(0, t.flash - dt * 3);
        if (bank.resetIn > 0) {
          bank.resetIn -= dt;
          // Never raise a target into a ball resting against the bank.
          if (bank.resetIn <= 0) resetBank(bank);
        }
      }
    },
  };
}
