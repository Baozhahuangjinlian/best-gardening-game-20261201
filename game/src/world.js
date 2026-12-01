// Sunny Acres — game state and rules. No rendering here: this module only
// knows plots, coins, days and what happens overnight.

import { CROPS, CROP_ORDER, TUNING, TOTAL_DAYS, seasonOf, isStarCrop } from './config.js';

export const STAGE_COUNT = 5; // 0 seed, 1 sprout, 2 growing, 3 mature, 4 harvestable

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, weed: false, snail: false };
}

export function createWorld(rng) {
  const plots = [];
  for (let i = 0; i < TUNING.cols * TUNING.rows; i++) plots.push(emptyPlot());
  const world = {
    day: 1,
    coins: TUNING.startCoins,
    seeds: { ...TUNING.startSeeds },
    harvested: 0,
    earned: 0,
    bestDay: 0, // most coins earned in a single day
    earnedToday: 0,
    market: {},
    plots,
    over: false,
    rng,
  };
  rollMarket(world);
  return world;
}

// Daily market: each crop's sell price varies +/- TUNING.marketSwing.
export function rollMarket(world) {
  for (const id of CROP_ORDER) {
    const base = CROPS[id].sell;
    const swing = 1 + (world.rng() * 2 - 1) * TUNING.marketSwing;
    world.market[id] = Math.max(1, Math.round(base * swing));
  }
}

export function plotIndex(col, row) {
  return row * TUNING.cols + col;
}

// Growth stage from watered-day progress: 0..4, 4 = ready to harvest.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  if (plot.progress >= crop.days) return STAGE_COUNT - 1;
  return Math.min(STAGE_COUNT - 2, Math.floor((plot.progress / crop.days) * (STAGE_COUNT - 1)));
}

export function isReady(plot) {
  return plot.crop !== null && stageOf(plot) === STAGE_COUNT - 1;
}

export function sellPrice(world, cropId) {
  const price = world.market[cropId] ?? CROPS[cropId].sell;
  return isStarCrop(cropId, world.day) ? price * TUNING.starBonus : price;
}

// --- player actions: each returns { ok, message } -------------------------

export function plant(world, index, cropId) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, message: 'No such plot.' };
  if (plot.crop) return { ok: false, message: 'Something already grows here.' };
  if (plot.weed) return { ok: false, message: 'Clear the weed first.' };
  if ((world.seeds[cropId] ?? 0) <= 0) return { ok: false, message: `No ${CROPS[cropId].name} seeds — buy some first.` };
  world.seeds[cropId]--;
  plot.crop = cropId;
  plot.progress = 0;
  return { ok: true, message: `${CROPS[cropId].name} planted.` };
}

export function water(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, message: 'No such plot.' };
  if (plot.moisture >= 3) return { ok: false, message: 'Soil is already soaked.' };
  plot.moisture = Math.min(3, plot.moisture + 2);
  return { ok: true, message: 'Watered.' };
}

export function harvest(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.crop) return { ok: false, message: 'Nothing to harvest here.' };
  if (!isReady(plot)) return { ok: false, message: 'Not ripe yet — give it another day.' };
  const price = sellPrice(world, plot.crop);
  const name = CROPS[plot.crop].name;
  world.coins += price;
  world.earned += price;
  world.earnedToday += price;
  world.harvested++;
  world.plots[index] = { ...emptyPlot(), moisture: plot.moisture };
  const star = isStarCrop(plot.crop, world.day) ? ' (season star ×2!)' : '';
  return { ok: true, message: `${name} sold for ${price} coins${star}`, coins: price };
}

export function clearPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, message: 'No such plot.' };
  if (plot.snail) {
    plot.snail = false;
    return { ok: true, message: 'Snail shooed away.' };
  }
  if (plot.weed) {
    plot.weed = false;
    return { ok: true, message: 'Weed pulled.' };
  }
  if (plot.crop) {
    const name = CROPS[plot.crop].name;
    world.plots[index] = { ...emptyPlot(), moisture: plot.moisture };
    return { ok: true, message: `${name} dug up.` };
  }
  return { ok: false, message: 'Nothing to clear here.' };
}

export function buySeed(world, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (world.coins < cost) return { ok: false, message: `Not enough coins for ${CROPS[cropId].name} seeds.` };
  world.coins -= cost;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  return { ok: true, message: `Bought 1 ${CROPS[cropId].name} seed.` };
}

// --- overnight ------------------------------------------------------------

// One watered day of growth. Winter is slow (half speed), a weed halves it.
function growthStep(world, plot) {
  const season = seasonOf(world.day);
  let step = season.id === 'winter' ? 0.5 : 1;
  if (plot.weed) step *= 0.5;
  plot.progress += step;
}

export function endDay(world) {
  const events = [];
  const season = seasonOf(world.day);
  for (const plot of world.plots) {
    // A snail left overnight eats one growth stage.
    if (plot.snail && plot.crop) {
      const crop = CROPS[plot.crop];
      plot.progress = Math.max(0, plot.progress - crop.days / (STAGE_COUNT - 1));
      events.push('A snail nibbled a crop overnight.');
    }
    if (plot.crop && plot.moisture >= 1) growthStep(world, plot);
    plot.moisture = Math.max(0, plot.moisture - 1);
    // New weeds sprout on empty plots; snails visit planted ones.
    if (!plot.crop && !plot.weed && world.rng() < TUNING.weedChance) {
      plot.weed = true;
      events.push('Weeds sprouted overnight.');
    } else if (plot.crop && !plot.snail && world.rng() < TUNING.snailChance) {
      plot.snail = true;
      events.push('A snail moved in overnight.');
    }
  }
  if (world.earnedToday > world.bestDay) world.bestDay = world.earnedToday;
  world.earnedToday = 0;
  world.day++;
  if (world.day > TOTAL_DAYS) {
    world.over = true;
  } else {
    rollMarket(world);
    const next = seasonOf(world.day);
    if (next.id !== season.id) events.push(`${next.name} has arrived!`);
  }
  return events;
}

export function grade(world) {
  if (world.earned >= 600) return 'S';
  if (world.earned >= 400) return 'A';
  if (world.earned >= 250) return 'B';
  if (world.earned >= 120) return 'C';
  return 'D';
}
