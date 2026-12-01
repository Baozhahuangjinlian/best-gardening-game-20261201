// Sunny Acres — staged screenshots. ?shot=<name>&seed=1 builds a fixed,
// deterministic scene and pauses the game so the screenshot is stable.
//
//   cover   — Summer day 10, beds at every growth stage, gardener with the
//             can at a bed, full HUD, water tool active.
//   plant   — Spring day 2, fresh sprouts, seeds just planted.
//   harvest — Autumn day 19, ripe pumpkins and tomatoes, harvest in progress.
//   winter  — Winter day 26, snow tint, calendar nearly full.

import { CROPS, CROP_ORDER, TUNING, seasonOf } from './config.js';
import { stageOf } from './world.js';

function setPlot(world, index, cropId, progress, moisture = 3, extra = {}) {
  world.plots[index] = {
    crop: cropId,
    progress,
    moisture,
    weed: false,
    snail: false,
    ...extra,
  };
}

function stageProgress(cropId, stage) {
  const days = CROPS[cropId].days;
  if (stage >= 4) return days;
  return (stage / 4) * days;
}

export const SHOTS = {
  cover: { day: 10, tool: 'water', selectedCrop: 'tomato' },
  plant: { day: 2, tool: 'seeds', selectedCrop: 'radish' },
  harvest: { day: 19, tool: 'harvest', selectedCrop: 'pumpkin' },
  winter: { day: 26, tool: 'water', selectedCrop: 'tomato' },
};

export function applyShot(world, name) {
  const shot = SHOTS[name];
  if (!shot) return null;
  world.day = shot.day;
  world.earnedToday = 0;

  // A healthy mid-game economy for every shot.
  world.coins = 86;
  world.seeds = { radish: 4, lettuce: 3, sunflower: 2, tomato: 2, pumpkin: 1 };
  world.harvested = 14;
  world.earned = 212;
  world.bestDay = 64;

  // Market prices fixed so the shop reads the same every time.
  for (const id of CROP_ORDER) world.market[id] = CROPS[id].sell;

  // Clear the beds, then lay out the scene for this shot.
  for (let i = 0; i < world.plots.length; i++) {
    world.plots[i] = { crop: null, progress: 0, moisture: 0, weed: false, snail: false };
  }

  if (name === 'cover') {
    // Summer: one bed at each growth stage, plus variety.
    setPlot(world, 0, 'radish', stageProgress('radish', 4), 3); // ripe radish
    setPlot(world, 1, 'lettuce', stageProgress('lettuce', 1), 2); // sprout
    setPlot(world, 2, 'sunflower', stageProgress('sunflower', 3), 3); // mature
    setPlot(world, 3, 'tomato', stageProgress('tomato', 2), 2); // growing
    setPlot(world, 4, 'pumpkin', stageProgress('pumpkin', 4), 3); // ripe pumpkin
    setPlot(world, 5, 'lettuce', stageProgress('lettuce', 3), 2);
    setPlot(world, 6, 'sunflower', stageProgress('sunflower', 4), 3); // ripe sunflower
    setPlot(world, 7, 'radish', stageProgress('radish', 2), 1);
    setPlot(world, 8, 'tomato', stageProgress('tomato', 4), 3); // ripe tomato
    setPlot(world, 9, 'pumpkin', stageProgress('pumpkin', 1), 2); // sprout
    setPlot(world, 10, 'lettuce', stageProgress('lettuce', 0), 1); // just sown
    world.plots[11] = { crop: null, progress: 0, moisture: 1, weed: true, snail: false };
  } else if (name === 'plant') {
    setPlot(world, 0, 'radish', stageProgress('radish', 1), 3);
    setPlot(world, 1, 'radish', stageProgress('radish', 0), 2);
    setPlot(world, 2, 'lettuce', stageProgress('lettuce', 1), 3);
    setPlot(world, 3, 'lettuce', stageProgress('lettuce', 0), 2);
    setPlot(world, 4, 'sunflower', stageProgress('sunflower', 0), 2);
    setPlot(world, 5, 'radish', stageProgress('radish', 1), 3);
    world.harvested = 0;
    world.earned = 0;
    world.coins = 40;
  } else if (name === 'harvest') {
    setPlot(world, 0, 'pumpkin', stageProgress('pumpkin', 4), 2);
    setPlot(world, 1, 'pumpkin', stageProgress('pumpkin', 4), 3);
    setPlot(world, 2, 'tomato', stageProgress('tomato', 4), 2);
    setPlot(world, 3, 'tomato', stageProgress('tomato', 4), 3);
    setPlot(world, 4, 'pumpkin', stageProgress('pumpkin', 3), 2);
    setPlot(world, 5, 'tomato', stageProgress('tomato', 3), 2);
    setPlot(world, 6, 'lettuce', stageProgress('lettuce', 4), 3);
    setPlot(world, 7, 'sunflower', stageProgress('sunflower', 4), 2);
    setPlot(world, 8, 'radish', stageProgress('radish', 4), 1);
    setPlot(world, 9, 'pumpkin', stageProgress('pumpkin', 2), 1);
    world.plots[10] = { crop: 'tomato', progress: stageProgress('tomato', 4), moisture: 2, weed: false, snail: true };
    world.harvested = 31;
    world.earned = 486;
    world.coins = 214;
  } else if (name === 'winter') {
    setPlot(world, 0, 'tomato', stageProgress('tomato', 3), 2);
    setPlot(world, 1, 'tomato', stageProgress('tomato', 4), 3);
    setPlot(world, 2, 'lettuce', stageProgress('lettuce', 2), 1);
    setPlot(world, 3, 'radish', stageProgress('radish', 3), 2);
    setPlot(world, 4, 'pumpkin', stageProgress('pumpkin', 2), 1);
    setPlot(world, 5, 'sunflower', stageProgress('sunflower', 1), 1);
    setPlot(world, 6, 'tomato', stageProgress('tomato', 2), 2);
    setPlot(world, 7, 'lettuce', stageProgress('lettuce', 4), 2);
    world.harvested = 42;
    world.earned = 598;
    world.coins = 176;
  }

  return shot;
}

// Sanity helper used by the play-test: every staged plot must be drawable.
export function shotSummary(world) {
  const counts = {};
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const key = `${plot.crop}:${stageOf(plot)}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return { day: world.day, season: seasonOf(world.day).name, plots: counts };
}

export function shotFromUrl() {
  try {
    return new URLSearchParams(window.location.search).get('shot');
  } catch {
    return null;
  }
}
