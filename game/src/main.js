// Sunny Acres — game loop, HUD wiring, title and year-end screens, and the
// ?shot= staging hook. The rules live in world.js, the drawing in render.js.

import { CROPS, CROP_ORDER, LAYOUT, SEASONS, TUNING, TOTAL_DAYS, seasonOf, seasonDay, isStarCrop, plotRect } from './config.js';
import { mulberry32, seedFromUrl } from './random.js';
import { createWorld, plant, water, harvest, clearPlot, buySeed, endDay, grade, sellPrice, isReady, stageOf } from './world.js';
import { drawWorld, makeFx, burst, floatText, updateFx } from './render.js';
import { bindInput, setWaterCursor } from './input.js';
import * as sfx from './audio.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = LAYOUT.width;
canvas.height = LAYOUT.height;

const rng = mulberry32(seedFromUrl());
const world = createWorld(rng);
const fx = makeFx();

let tool = 'seeds';
let selectedCrop = 'radish';
let started = false;
let shotMode = false;
let lastFrame = performance.now();

// --- DOM ---------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const calendarEl = $('calendar');
const coinsEl = $('coins');
const dayEl = $('day-label');
const seasonEl = $('season-label');
const shopEl = $('shop');
const tallyEl = $('harvest-tally');
const toastEl = $('toast');
const titleEl = $('title-screen');
const yearEndEl = $('yearend');
const helpEl = $('help-panel');

let toastTimer = null;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

// --- HUD ---------------------------------------------------------------------

function buildCalendar() {
  calendarEl.innerHTML = '';
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const cell = document.createElement('div');
    cell.className = 'cal-cell';
    cell.dataset.day = String(d);
    const season = seasonOf(d);
    cell.style.background = season.id === 'spring' ? '#f6c6d8'
      : season.id === 'summer' ? '#ffe066'
      : season.id === 'autumn' ? '#f0a35e'
      : '#cfe0f0';
    cell.textContent = String(d);
    cell.title = `${season.name} ${seasonDay(d)}`;
    calendarEl.appendChild(cell);
  }
}

function buildShop() {
  shopEl.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const card = document.createElement('div');
    card.className = 'seed-card';
    card.dataset.crop = id;
    card.innerHTML = `
      <button class="seed-pick" type="button">
        <span class="seed-line">
          <span class="seed-dot" style="background:${crop.fruit}"></span>
          <span class="seed-name">${crop.name}</span>
          <span class="seed-star"></span>
        </span>
        <span class="seed-meta">${crop.days}d · sell ${world.market[id]}</span>
      </button>
      <button class="seed-buy" type="button">Buy ${crop.seedCost}c</button>`;
    card.querySelector('.seed-pick').addEventListener('click', () => selectCrop(id));
    card.querySelector('.seed-buy').addEventListener('click', (event) => {
      event.stopPropagation();
      const result = buySeed(world, id);
      if (result.ok) sfx.playCoin();
      toast(result.message);
      updateHud();
    });
    shopEl.appendChild(card);
  }
}

function updateHud() {
  const season = seasonOf(world.day);
  coinsEl.textContent = `${world.coins} coins`;
  dayEl.textContent = `Day ${Math.min(world.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`;
  seasonEl.textContent = `${season.name} · Day ${seasonDay(world.day)} of ${TUNING.daysPerSeason}`;
  for (const cell of calendarEl.children) {
    const d = Number(cell.dataset.day);
    cell.classList.toggle('today', d === world.day);
    cell.classList.toggle('past', d < world.day);
  }
  for (const card of shopEl.children) {
    const id = card.dataset.crop;
    card.classList.toggle('selected', id === selectedCrop && tool === 'seeds');
    card.querySelector('.seed-meta').textContent = `${CROPS[id].days}d · sell ${sellPrice(world, id)} · seeds: ${world.seeds[id] ?? 0}`;
    card.querySelector('.seed-star').textContent = isStarCrop(id, world.day) ? '★ ×2' : '';
    card.querySelector('.seed-buy').disabled = world.coins < CROPS[id].seedCost;
  }
  tallyEl.textContent = `Harvested: ${world.harvested} · Earned: ${world.earned} coins`;
  for (const button of document.querySelectorAll('[data-tool]')) {
    button.classList.toggle('active', button.dataset.tool === tool);
  }
  setWaterCursor(canvas, tool === 'water');
  $('mute-btn').textContent = sfx.isMuted() ? 'Sound: Off' : 'Sound: On';
}

function selectCrop(id) {
  selectedCrop = id;
  tool = 'seeds';
  sfx.playClick();
  updateHud();
}

function setTool(next) {
  tool = next;
  sfx.playClick();
  updateHud();
}

// --- actions -------------------------------------------------------------------

function onPlot(index, point) {
  if (!started || world.over) return;
  const plot = world.plots[index];
  const cx = point.centerX;
  const cy = point.centerY;
  if (tool === 'seeds') {
    const result = plant(world, index, selectedCrop);
    if (result.ok) {
      sfx.playPlant();
      burst(fx, cx, cy, 'leaf', CROPS[selectedCrop].leaf, 8);
    }
    toast(result.message);
  } else if (tool === 'water') {
    const result = water(world, index);
    if (result.ok) {
      sfx.playWater();
      burst(fx, cx, cy - 10, 'drop', '#6db3e8', 12);
    }
    toast(result.message);
  } else if (tool === 'harvest') {
    const result = harvest(world, index);
    if (result.ok) {
      sfx.playCoin();
      burst(fx, cx, cy - 20, 'coin', '#f5c518', 12);
      floatText(fx, cx, cy - 40, `+${result.coins}`, '#b8860b');
    }
    toast(result.message);
  } else if (tool === 'shovel') {
    const had = plot.weed || plot.snail || plot.crop;
    const result = clearPlot(world, index);
    if (result.ok && had) {
      sfx.playWeed();
      burst(fx, cx, cy - 10, 'leaf', '#7a9a4d', 8);
    }
    toast(result.message);
  }
  updateHud();
}

function onEndDay() {
  if (!started || world.over) return;
  const events = endDay(world);
  sfx.playDay();
  toast(events.length > 0 ? events.join(' ') : `Day ${world.day - 1} done. ${seasonOf(world.day).name} ${seasonDay(world.day)}.`);
  if (world.over) showYearEnd();
  updateHud();
}

function showYearEnd() {
  $('final-earned').textContent = `${world.earned} coins`;
  $('final-harvest').textContent = String(world.harvested);
  $('final-best').textContent = `${world.bestDay} coins`;
  $('final-grade').textContent = grade(world);
  yearEndEl.classList.remove('hidden');
}

// --- screens -------------------------------------------------------------------

$('start-btn').addEventListener('click', () => {
  started = true;
  titleEl.classList.add('hidden');
  sfx.playDay();
  toast('Plant seeds, water them, harvest when ripe. End the day to grow.');
});

$('restart-btn').addEventListener('click', () => window.location.reload());
$('end-day-btn').addEventListener('click', onEndDay);
$('mute-btn').addEventListener('click', () => {
  sfx.toggleMute();
  updateHud();
});
$('help-btn').addEventListener('click', () => helpEl.classList.toggle('hidden'));
$('close-help').addEventListener('click', () => helpEl.classList.add('hidden'));

for (const button of document.querySelectorAll('[data-tool]')) {
  button.addEventListener('click', () => setTool(button.dataset.tool));
}

bindInput(canvas, {
  onPlot,
  onEndDay,
  onMute: () => {
    sfx.toggleMute();
    updateHud();
  },
  onSelectCrop: selectCrop,
  onTool: setTool,
});

// --- staged screenshots ---------------------------------------------------------

const shotName = shotFromUrl();
if (shotName) {
  const shot = applyShot(world, shotName);
  if (shot) {
    shotMode = true;
    started = true;
    tool = shot.tool;
    selectedCrop = shot.selectedCrop;
    titleEl.classList.add('hidden');
  }
}

// --- loop ------------------------------------------------------------------------

buildCalendar();
buildShop();
updateHud();

function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  updateFx(fx, dt);
  drawWorld(ctx, world, fx, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a little debug surface for the headless play-test.
window.__sunnyAcres = { world, fx, stageOf, isReady, plotRect };
