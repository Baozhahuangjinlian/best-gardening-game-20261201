// Sunny Acres — canvas drawing. Beds, soil, crops at every stage, the
// gardener with a watering can, season weather and feedback particles.

import { CROPS, LAYOUT, plotRect, seasonOf, TUNING } from './config.js';
import { stageOf, isReady } from './world.js';

const SOIL_COLORS = ['#c49a6c', '#a87a4e', '#8a5f36', '#6e4526'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- crops -----------------------------------------------------------------

function drawCrop(ctx, cropId, stage, cx, baseY, s) {
  const crop = CROPS[cropId];
  const leafC = crop.leaf;
  const fruitC = crop.fruit;
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#5a3a1e';
    for (const dx of [-14, 0, 14]) ellipse(ctx, cx + dx * s, baseY - 6 * s, 3.5 * s, 3 * s);
    return;
  }
  if (stage === 1) {
    // Sprout: two fresh leaves.
    ctx.strokeStyle = leafC;
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14 * s);
    ctx.stroke();
    leaf(ctx, cx, baseY - 12 * s, 13 * s, -0.7, leafC);
    leaf(ctx, cx, baseY - 12 * s, 13 * s, 0.7, leafC);
    return;
  }
  if (stage === 2) {
    // Growing: stem with leaves.
    ctx.strokeStyle = leafC;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 30 * s);
    ctx.stroke();
    leaf(ctx, cx, baseY - 14 * s, 18 * s, -0.8, leafC);
    leaf(ctx, cx, baseY - 22 * s, 18 * s, 0.8, leafC);
    leaf(ctx, cx, baseY - 30 * s, 12 * s, -0.3, leafC);
    return;
  }
  // Stages 3 (mature) and 4 (harvestable): full plant, fruit grows with stage.
  const tall = cropId === 'sunflower' ? 1.7 : 1;
  const topY = baseY - 44 * s * tall;
  ctx.strokeStyle = leafC;
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  if (cropId === 'tomato') {
    ctx.quadraticCurveTo(cx - 12 * s, baseY - 22 * s, cx - 4 * s, topY);
  } else {
    ctx.lineTo(cx, topY);
  }
  ctx.stroke();
  leaf(ctx, cx, baseY - 16 * s, 22 * s, -0.9, leafC);
  leaf(ctx, cx, baseY - 26 * s, 22 * s, 0.9, leafC);
  leaf(ctx, cx, topY + 4 * s, 16 * s, -0.4, leafC);

  if (cropId === 'radish') {
    // Red root shoulders out of the soil, green top above.
    ctx.fillStyle = fruitC;
    ellipse(ctx, cx, baseY - 8 * s, 15 * s, 12 * s);
    ctx.fillStyle = '#c93327';
    ellipse(ctx, cx - 5 * s, baseY - 12 * s, 5 * s, 4 * s);
    leaf(ctx, cx, topY + 2 * s, 18 * s, -0.6, '#4da154');
    leaf(ctx, cx, topY + 2 * s, 18 * s, 0.6, '#4da154');
  } else if (cropId === 'lettuce') {
    ctx.fillStyle = fruitC;
    for (const [dx, dy, r] of [[-10, -8, 11], [10, -8, 11], [0, -16, 12], [-4, -4, 10], [6, -4, 10]]) {
      ellipse(ctx, cx + dx * s, baseY + dy * s, r * s, r * 0.8 * s);
    }
  } else if (cropId === 'sunflower') {
    // Yellow petals around a brown centre, high on a tall stem.
    ctx.fillStyle = fruitC;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * 15 * s, topY + Math.sin(a) * 15 * s, 8 * s, 5 * s);
    }
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, cx, topY, 11 * s, 11 * s);
  } else if (cropId === 'tomato') {
    const n = stage === 4 ? 3 : 2;
    const spots = [[-12, -18], [8, -28], [0, -12]];
    ctx.fillStyle = fruitC;
    for (let i = 0; i < n; i++) {
      const [dx, dy] = spots[i];
      ellipse(ctx, cx + dx * s, baseY + dy * s, (stage === 4 ? 10 : 7) * s, (stage === 4 ? 10 : 7) * s);
    }
  } else if (cropId === 'pumpkin') {
    ctx.fillStyle = fruitC;
    const r = stage === 4 ? 24 : 17;
    ellipse(ctx, cx, baseY - 12 * s, r * s, (r * 0.82) * s);
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 12 * s - r * 0.8 * s);
    ctx.quadraticCurveTo(cx + 4 * s, baseY - 12 * s - r * 1.2 * s, cx + 8 * s, baseY - 12 * s - r * s);
    ctx.stroke();
  }
  if (stage === 4) {
    // Harvestable sparkle.
    ctx.fillStyle = '#fff7ae';
    for (const [dx, dy] of [[-26, -34], [24, -40], [30, -8]]) {
      star(ctx, cx + dx * s, baseY + dy * s, 5 * s);
    }
  }
}

function star(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.4;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// --- weeds, snails, gardener ------------------------------------------------

function drawWeed(ctx, x, y, s) {
  ctx.strokeStyle = '#2f7a2e';
  ctx.lineWidth = 3 * s;
  for (const [dx, h, lean] of [[-8, 22, -0.4], [0, 28, 0], [8, 20, 0.4]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y);
    ctx.quadraticCurveTo(x + (dx + lean * 20) * s, y - h * 0.6 * s, x + (dx + lean * 30) * s, y - h * s);
    ctx.stroke();
  }
}

function drawSnail(ctx, x, y, s) {
  ctx.fillStyle = '#c98f4e';
  ellipse(ctx, x, y - 8 * s, 11 * s, 9 * s);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(x, y - 8 * s, 5 * s, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7a6a55';
  ellipse(ctx, x + 10 * s, y - 2 * s, 9 * s, 4 * s);
  ctx.strokeStyle = '#7a6a55';
  ctx.beginPath();
  ctx.moveTo(x + 16 * s, y - 4 * s);
  ctx.lineTo(x + 18 * s, y - 12 * s);
  ctx.stroke();
}

function drawGardener(ctx, x, y, holdingCan) {
  const s = 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, x, y + 2, 26 * s, 6 * s);
  // Legs.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 26);
  ctx.lineTo(x - 8, y);
  ctx.moveTo(x + 6, y - 26);
  ctx.lineTo(x + 8, y);
  ctx.stroke();
  // Shirt.
  ctx.fillStyle = '#3f7d3a';
  roundRect(ctx, x - 15, y - 52, 30, 28, 8);
  ctx.fill();
  // Arm reaching right, holding the can.
  ctx.strokeStyle = '#3f7d3a';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 46);
  ctx.lineTo(x + 30, y - 34);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ellipse(ctx, x, y - 62, 11, 12);
  ctx.fillStyle = '#e8c15a';
  ellipse(ctx, x, y - 70, 17, 5);
  ctx.fillStyle = '#d9a93f';
  ellipse(ctx, x, y - 74, 10, 6);
  if (holdingCan) {
    // Watering can in hand, tilted over the bed.
    const cx = x + 42;
    const cy = y - 30;
    ctx.fillStyle = '#4a7fa5';
    roundRect(ctx, cx - 12, cy - 8, 24, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#3a6a8c';
    ctx.fillRect(cx - 14, cy - 12, 6, 6);
    ctx.strokeStyle = '#4a7fa5';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 2);
    ctx.lineTo(cx + 26, cy - 12);
    ctx.stroke();
    ctx.fillStyle = '#7fb3d5';
    ellipse(ctx, cx + 28, cy - 13, 4, 3);
  }
}

// --- the whole scene ---------------------------------------------------------

export function drawWorld(ctx, world, fx, t) {
  const season = seasonOf(world.day);
  const W = LAYOUT.width;
  const H = LAYOUT.height;

  // Grass.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 40; i++) {
    const gx = ((i * 173) % 960) + 20;
    const gy = ((i * 97) % 560) + 20;
    ellipse(ctx, gx, gy, 14, 5);
  }

  // Beds.
  for (let row = 0; row < TUNING.rows; row++) {
    for (let col = 0; col < TUNING.cols; col++) {
      const index = row * TUNING.cols + col;
      const plot = world.plots[index];
      const r = plotRect(col, row);
      // Wooden frame.
      ctx.fillStyle = '#8a5a2b';
      roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
      ctx.fill();
      ctx.fillStyle = '#a9743c';
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
      ctx.fill();
      // Soil, darker when moist.
      ctx.fillStyle = SOIL_COLORS[plot.moisture];
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.10)';
      ctx.lineWidth = 2;
      for (let f = 1; f < 4; f++) {
        const fy = r.y + (r.h / 4) * f;
        ctx.beginPath();
        ctx.moveTo(r.x + 8, fy);
        ctx.lineTo(r.x + r.w - 8, fy);
        ctx.stroke();
      }
      // Moisture drops shown in the corner.
      ctx.fillStyle = '#6db3e8';
      for (let d = 0; d < plot.moisture; d++) {
        ctx.beginPath();
        ctx.arc(r.x + 16 + d * 14, r.y + 14, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crop.
      if (plot.crop) {
        const stage = stageOf(plot);
        drawCrop(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 22, 1);
        if (isReady(plot)) {
          // Pulsing golden rim: ready to harvest.
          ctx.strokeStyle = `rgba(255, 215, 64, ${0.55 + 0.35 * Math.sin(t / 300)})`;
          ctx.lineWidth = 4;
          roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8);
          ctx.stroke();
        }
      }
      if (plot.weed) drawWeed(ctx, r.x + 26, r.y + r.h - 18, 1);
      if (plot.snail) drawSnail(ctx, r.x + r.w - 34, r.y + r.h - 14, 1);
      // Crop name tag on planted plots.
      if (plot.crop) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const label = CROPS[plot.crop].name + (isReady(plot) ? ' ✓' : '');
        ctx.fillText(label, r.x + r.w / 2, r.y + 4);
      }
    }
  }

  // Gardener at the garden edge, watering can in hand.
  drawGardener(ctx, LAYOUT.gardener.x, LAYOUT.gardener.y, true);

  // Season sign at the bottom right.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, W - 250, H - 52, 236, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#4a3a22';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${season.name} · Day ${world.day} of ${TUNING.daysPerSeason * TUNING.seasonsPerYear}`, W - 132, H - 32);

  // Particles.
  for (const p of fx.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.kind === 'coin') {
      ellipse(ctx, p.x, p.y, 7, 7);
      ctx.fillStyle = '#fff3b0';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$', p.x, p.y - 3);
    } else if (p.kind === 'drop') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ellipse(ctx, p.x, p.y, p.size, p.size * 0.7);
    }
  }
  ctx.globalAlpha = 1;

  // Floating "+N" texts.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of fx.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Season tint + drifting weather.
  ctx.fillStyle = season.tint;
  ctx.fillRect(0, 0, W, H);
  drawDrift(ctx, season.drift, t);
}

function drawDrift(ctx, kind, t) {
  const n = 26;
  for (let i = 0; i < n; i++) {
    const speed = 0.02 + (i % 5) * 0.008;
    const x = (((i * 137 + t * speed * 60) % 1000) / 1000) * 960;
    const y = ((i * 211 + t * speed * 34) % 620) - 10;
    const sway = Math.sin(t / 700 + i) * 8;
    if (kind === 'petal') {
      ctx.fillStyle = 'rgba(244, 178, 205, 0.85)';
      ellipse(ctx, x + sway, y, 6, 4);
    } else if (kind === 'pollen') {
      ctx.fillStyle = 'rgba(255, 240, 150, 0.7)';
      ellipse(ctx, x + sway, y, 2.5, 2.5);
    } else if (kind === 'leaf') {
      ctx.fillStyle = 'rgba(230, 126, 34, 0.8)';
      ellipse(ctx, x + sway, y, 6, 4);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ellipse(ctx, x + sway * 0.5, y, 3, 3);
    }
  }
}

// --- feedback helpers ---------------------------------------------------------

export function makeFx() {
  return { particles: [], floats: [] };
}

export function burst(fx, x, y, kind, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * 60;
    fx.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 500 + Math.random() * 300,
      maxLife: 800,
      color,
      kind,
      size: 3 + Math.random() * 3,
    });
  }
}

export function floatText(fx, x, y, text, color = '#1d7a1d') {
  fx.floats.push({ x, y, text, color, life: 1100, maxLife: 1100 });
}

export function updateFx(fx, dt) {
  const step = dt / 1000;
  for (const p of fx.particles) {
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.vy += 120 * step;
    p.life -= dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const f of fx.floats) {
    f.y -= 28 * step;
    f.life -= dt;
  }
  fx.floats = fx.floats.filter((f) => f.life > 0);
}
