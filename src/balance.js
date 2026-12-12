// Everything that decides how fast the game goes, all in one place. These numbers never change while playing:
// a tree with 10 health has 10 health for everybody, with the first axe and with the best one.
//
// The rule behind them: whoever comes to a new island needs about 6 hits for a tree. After everything
// on the island has been bought it is 1 or 2, and from the next island on these trees fall at the first hit.

/**
 * The islands. The key is the place: world * 4 + island.
 * hp: health of a tree, cups: trophies of a normal tree (a rare one pays double), bridge: wood for one of the three parts,
 * pet: price of the egg or the pet that is sold there, mult: strength of that pet.
 */
export const ISLANDS = {
  0: { hp: 10, cups: 2, bridge: 350, pet: 30 },
  1: { hp: 250, cups: 14, bridge: 10000, pet: 1200 },
  2: { hp: 1500, cups: 75, bridge: 70000, pet: 12000 },
  4: { hp: 9000, cups: 400, bridge: 600000, pet: 150000 },
  5: { hp: 53000, cups: 2200, bridge: 3e6, pet: 900000 },
  6: { hp: 320000, cups: 12000, bridge: 18e6, pet: 6e6 },
  8: { hp: 1.9e6, cups: 65000, bridge: 180e6, pet: 250e6, mult: 30 },
  9: { hp: 12e6, cups: 350000, bridge: 800e6, pet: 1.5e9, mult: 40 },
  10: { hp: 72e6, cups: 2e6, bridge: 6e9, pet: 18e9, mult: 52 },
  12: { hp: 430e6, cups: 11e6, bridge: 30e9, pet: 100e9, mult: 68 },
  13: { hp: 2.6e9, cups: 60e6, bridge: 180e9, pet: 800e9, mult: 88 },
  14: { hp: 16e9, cups: 330e6, bridge: 1.2e12, pet: 6e12, mult: 115 },
  16: { hp: 96e9, cups: 1.8e9, bridge: 7e12, pet: 45e12, mult: 150 },
  17: { hp: 580e9, cups: 10e9, bridge: 40e12, pet: 300e12, mult: 195 },
  18: { hp: 3.5e12, cups: 55e9, bridge: 250e12, pet: 2.5e15, mult: 255 },
};

/** The bosses at the end of the five worlds: health and trophies. */
export const BOSSES = [[180000, 4500], [45e6, 700000], [10e9, 120e6], [1.2e12, 20e9], [500e12, 3.5e12]];

/** Damage and price of every axe, in the order of the islands where they are meant to be bought. */
const AXES = {
  Axe_1: [1, 0],
  Axe_2: [3, 60], Axe_3: [8, 500],
  Axe_4: [17, 3000], Axe_7: [22, 7000],
  Axe_5: [53, 30000], X_Sakura: [79, 70000],
  Axe_6: [200, 300000], Axe_8: [330, 800000],
  Axe_9: [890, 2e6], X_Dragon: [1500, 5e6],
  Axe_10: [4100, 15e6], X_Thunder: [7100, 35e6],
  Axe_12: [24000, 600e6],
  Axe_13: [93000, 4e9],
  Axe_14: [230000, 12e9], X_Void: [370000, 30e9],
  Axe_15: [1.7e6, 300e9],
  X_Glitch: [7.8e6, 2e12],
  Axe_16: [37e6, 15e12],
  Axe_17: [170e6, 120e12],
  Axe_11: [790e6, 800e12],
  X_Galaxy: [3.6e9, 6e15],
};
export const axeValue = (id) => ({ dmg: AXES[id][0], price: AXES[id][1] });

/** Looks only change how you look, so they are the things to save for. Trails also make you a little faster. */
export const LOOKS = { Hero: 0, Hero_Crimson: 5000, Hero_Frost: 150000, Hero_Gold: 5e6, 'Skin 9': 300e6, 'Skin 10': 20e9, Hero_Galaxy: 5e12 };

/** Two leading digits are enough: 5.4K, not 5387. */
const round = (n) => { const e = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / e) * e; };
export const islandOf = (level) => ISLANDS[level] || ISLANDS[level - 1] || ISLANDS[18];

/** Puts the numbers into the data of the original game. */
export function balance(items) {
  items.worlds.forEach((w, i) => {
    [w.boss.hp, w.boss.cups] = BOSSES[i];
    w.locs.forEach((l, k) => {
      const q = ISLANDS[i * 4 + k];
      l.common.cups = q.cups; l.rare.cups = q.cups * 2; l.petPrice = q.pet;
      if (l.egg) items.eggs.find((e) => e.id === l.egg).price = q.pet;
      if (l.show) items.pets.find((p) => p.id === l.show).mult = q.mult;
    });
  });
  for (const a of items.axes) Object.assign(a, axeValue(a.id));
  // Trails cost as many eggs as before, at the island where their old price belonged.
  const was = [30, 150, 1000, 3500, 15000, 30000, 70000, 150000, 250000, 300000, 500000, 700000, 1e6, 2e6, 4.5e6], now = Object.values(ISLANDS).map((q) => q.pet);
  for (const t of items.trails) { const p = { 1: 500, 2: 900000 }[t.type] || t.price; let i = was.length - 1; while (i > 0 && was[i] > p) i--; t.price = p ? round((p / was[i]) * now[i]) : 0; }
  return items;
}

// How many eggs (or parts of a bridge) the presents are worth, always measured by the island you have reached.
const GIFTS = {
  DailyRewards: { cups: [1.5, 2.5, 5, 8], wood: [0.25, 0.5] },
  TimeRewards: { cups: [0.5, 1.5, 2.5], wood: [0.15, 0.25] },
  WheelRewards: { cups: [0.5, 1.5, 3], wood: [0.1, 0.35, 0.7] },
};
export function gift(kind, [type, row], level) { const q = islandOf(level); return round(GIFTS[kind][type][row] * (type === 'cups' ? q.pet / (q.mult ? 4 : 1) : q.bridge)); }
