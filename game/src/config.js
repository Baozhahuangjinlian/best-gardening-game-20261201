// Sunny Acres — tuning, crops, seasons and board layout.
// Everything the rules need lives here so world.js stays pure logic.

export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', days: 2, seedCost: 5, sell: 12,
    starSeason: 'spring', leaf: '#3f9e4d', fruit: '#e2483d',
    blurb: 'Quick and cheap. Spring star: sells double in Spring.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', days: 3, seedCost: 8, sell: 20,
    starSeason: null, leaf: '#57b25e', fruit: '#7ed07a',
    blurb: 'Steady leafy green, ready in three days.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', days: 3, seedCost: 10, sell: 18,
    starSeason: 'summer', leaf: '#4d8f3a', fruit: '#f5c518',
    blurb: 'Tall and sunny. Summer star: sells double in Summer.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 4, seedCost: 12, sell: 32,
    starSeason: 'winter', leaf: '#3c7d44', fruit: '#d92b1f',
    blurb: 'Vine fruit, worth the wait. Winter star: greenhouse tomatoes sell double in Winter.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 6, seedCost: 20, sell: 60,
    starSeason: 'autumn', leaf: '#4a7a33', fruit: '#ef7d1a',
    blurb: 'Slow and heavy. Autumn star: sells double in Autumn.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'sunflower', 'tomato', 'pumpkin'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', tint: 'rgba(244, 178, 205, 0.10)', sky: '#bfe3b0', drift: 'petal' },
  { id: 'summer', name: 'Summer', tint: 'rgba(255, 214, 64, 0.07)', sky: '#a8d97e', drift: 'pollen' },
  { id: 'autumn', name: 'Autumn', tint: 'rgba(230, 126, 34, 0.10)', sky: '#d8c08a', drift: 'leaf' },
  { id: 'winter', name: 'Winter', tint: 'rgba(190, 214, 240, 0.16)', sky: '#cfd8d3', drift: 'snow' },
];

export const TUNING = {
  startCoins: 40,
  startSeeds: { radish: 2, lettuce: 1, sunflower: 0, tomato: 0, pumpkin: 0 },
  daysPerSeason: 7,
  seasonsPerYear: 4,
  cols: 4,
  rows: 3,
  marketSwing: 0.2, // daily price varies +/-20% around the sell price
  weedChance: 0.16, // overnight, per empty plot
  snailChance: 0.10, // overnight, per planted plot
  starBonus: 2, // seasonal star crop sells double
};

export const TOTAL_DAYS = TUNING.daysPerSeason * TUNING.seasonsPerYear; // 28

// Canvas board geometry (canvas is 960 x 500).
export const LAYOUT = {
  width: 960,
  height: 500,
  plotX: 70,
  plotY: 24,
  plotW: 196,
  plotH: 120,
  gapX: 14,
  gapY: 12,
  gardener: { x: 105, y: 448 },
};

export function plotRect(col, row) {
  return {
    x: LAYOUT.plotX + col * (LAYOUT.plotW + LAYOUT.gapX),
    y: LAYOUT.plotY + row * (LAYOUT.plotH + LAYOUT.gapY),
    w: LAYOUT.plotW,
    h: LAYOUT.plotH,
  };
}

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / TUNING.daysPerSeason));
  return SEASONS[index];
}

export function seasonDay(day) {
  return ((day - 1) % TUNING.daysPerSeason) + 1;
}

export function isStarCrop(cropId, day) {
  return CROPS[cropId].starSeason === seasonOf(day).id;
}
