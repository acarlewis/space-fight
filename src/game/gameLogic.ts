import type {
  GameState,
  StarData,
  BulletData,
  EnemyData,
  EnemyBulletData,
  BombData,
  PickupData,
  UpdateResult,
} from './types';
import {
  PLAYER_W,
  PLAYER_H,
  PLAYER_Y_FROM_BOTTOM,
  BULLET_W,
  BULLET_H,
  BULLET_SPEED,
  BULLET_INTERVAL,
  ENEMY_W,
  ENEMY_H,
  ENEMY_SPAWN_INTERVAL,
  ENEMY_SHOOT_INTERVAL,
  ENEMY_BULLET_W,
  ENEMY_BULLET_H,
  ENEMY_BULLET_SPEED,
  BOMB_R,
  BOMB_SPEED,
  PICKUP_R,
  PICKUP_SPEED,
  SPECIAL_SPAWN_INTERVAL,
  STAR_COUNT,
  SCORE_PER_ENEMY,
  SCORE_PER_PICKUP,
} from './constants';

// Called once on the JS thread — Math.random() is fine here
export function createInitialState(width: number, height: number): GameState {
  const stars: StarData[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.5 + 0.5,
      speed: Math.random() * 2.5 + 0.5,
    });
  }
  return {
    active: true,
    score: 0,
    // -1 sentinel: frame callback initialises these to `now` on first tick
    lastBulletTime: -1,
    lastEnemyTime: -1,
    lastSpecialTime: -1,
    nextId: 1,
    bullets: [],
    enemies: [],
    enemyBullets: [],
    bombs: [],
    pickups: [],
    stars,
    width,
    height,
  };
}

// Axis-aligned bounding-box overlap test
function rectsOverlap(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
): boolean {
  'worklet';
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// Pure update function — runs as a Reanimated worklet on the UI thread every frame
export function updateGame(gs: GameState, now: number, px: number): UpdateResult {
  'worklet';

  // First frame: seed timing so intervals start from now instead of epoch 0
  if (gs.lastBulletTime === -1) {
    return {
      state: { ...gs, lastBulletTime: now, lastEnemyTime: now, lastSpecialTime: now },
      shotFired: false,
      enemyKilled: false,
      pickupCollected: false,
      gameEnded: false,
    };
  }

  const W = gs.width;
  const H = gs.height;
  const PY = H - PLAYER_Y_FROM_BOTTOM;
  const pcx = px + PLAYER_W / 2;
  const pcy = PY + PLAYER_H / 2;

  let { score, nextId } = gs;
  let gameEnded = false;
  let shotFired = false;
  let enemyKilled = false;
  let pickupCollected = false;

  // ── Stars: scroll down, wrap at bottom ──────────────────────────────────
  const newStars: StarData[] = gs.stars.map(s => ({
    ...s,
    y: s.y + s.speed > H ? 0 : s.y + s.speed,
  }));

  // ── Player bullets: move up, auto-fire ──────────────────────────────────
  let newBullets: BulletData[] = gs.bullets
    .map(b => ({ ...b, y: b.y - BULLET_SPEED }))
    .filter(b => b.y > -BULLET_H);

  let lastBulletTime = gs.lastBulletTime;
  if (now - lastBulletTime >= BULLET_INTERVAL) {
    newBullets.push({
      id: nextId++,
      x: px + PLAYER_W / 2 - BULLET_W / 2,
      y: PY - BULLET_H,
    });
    lastBulletTime = now;
    shotFired = true;
  }

  // ── Enemy bullets: move down, check player collision ────────────────────
  let newEnemyBullets: EnemyBulletData[] = gs.enemyBullets
    .map(eb => ({ ...eb, y: eb.y + ENEMY_BULLET_SPEED }))
    .filter(eb => eb.y < H + ENEMY_BULLET_H);

  for (const eb of newEnemyBullets) {
    if (rectsOverlap(eb.x, eb.y, ENEMY_BULLET_W, ENEMY_BULLET_H, px, PY, PLAYER_W, PLAYER_H)) {
      gameEnded = true;
      break;
    }
  }

  // ── Enemies: spawn, move, shoot, collide with player + bullets ───────────
  const pool: EnemyData[] = gs.enemies.filter(e => e.y < H + ENEMY_H);
  let lastEnemyTime = gs.lastEnemyTime;
  if (now - lastEnemyTime >= ENEMY_SPAWN_INTERVAL) {
    pool.push({
      id: nextId++,
      x: Math.random() * (W - ENEMY_W),
      y: -ENEMY_H,
      colorIdx: Math.floor(Math.random() * 6),
      speed: 3 + Math.random() * 3,
      lastShot: now,
    });
    lastEnemyTime = now;
  }

  const hitBulletIds: number[] = [];
  const finalEnemies: EnemyData[] = [];

  for (const en of pool) {
    const ey = en.y + en.speed;

    // Enemy body touches player
    if (!gameEnded && rectsOverlap(en.x, ey, ENEMY_W, ENEMY_H, px, PY, PLAYER_W, PLAYER_H)) {
      gameEnded = true;
      continue;
    }

    // Player bullet hits enemy
    let killed = false;
    for (const b of newBullets) {
      if (!hitBulletIds.includes(b.id) &&
          rectsOverlap(b.x, b.y, BULLET_W, BULLET_H, en.x, ey, ENEMY_W, ENEMY_H)) {
        hitBulletIds.push(b.id);
        killed = true;
        score += SCORE_PER_ENEMY;
        enemyKilled = true;
        break;
      }
    }
    if (killed) continue;

    // Enemy fires back
    const movedEn: EnemyData = { ...en, y: ey };
    if (now - en.lastShot >= ENEMY_SHOOT_INTERVAL) {
      newEnemyBullets.push({
        id: nextId++,
        x: en.x + ENEMY_W / 2 - ENEMY_BULLET_W / 2,
        y: ey + ENEMY_H,
      });
      movedEn.lastShot = now;
    }

    finalEnemies.push(movedEn);
  }

  newBullets = newBullets.filter(b => !hitBulletIds.includes(b.id));

  // ── Bombs: move down, check player collision (circle vs AABB approx) ────
  const newBombs: BombData[] = gs.bombs
    .map(bm => ({ ...bm, y: bm.y + BOMB_SPEED }))
    .filter(bm => bm.y < H + BOMB_R * 2);

  if (!gameEnded) {
    for (const bm of newBombs) {
      const dx = bm.x + BOMB_R - pcx;
      const dy = bm.y + BOMB_R - pcy;
      if (Math.sqrt(dx * dx + dy * dy) < BOMB_R + 22) {
        gameEnded = true;
        break;
      }
    }
  }

  // ── Pickups: move down, collect on contact ───────────────────────────────
  const movedPickups: PickupData[] = gs.pickups
    .map(pk => ({ ...pk, y: pk.y + PICKUP_SPEED }))
    .filter(pk => pk.y < H + PICKUP_R * 2);

  const finalPickups: PickupData[] = [];
  for (const pk of movedPickups) {
    const dx = pk.x + PICKUP_R - pcx;
    const dy = pk.y + PICKUP_R - pcy;
    if (Math.sqrt(dx * dx + dy * dy) < PICKUP_R + 22) {
      score += SCORE_PER_PICKUP;
      pickupCollected = true;
    } else {
      finalPickups.push(pk);
    }
  }

  // ── Special items: spawn bomb or pickup on interval ──────────────────────
  let lastSpecialTime = gs.lastSpecialTime;
  if (now - lastSpecialTime >= SPECIAL_SPAWN_INTERVAL) {
    if (Math.random() > 0.5) {
      newBombs.push({ id: nextId++, x: Math.random() * (W - BOMB_R * 2), y: -BOMB_R * 2 });
    } else {
      finalPickups.push({ id: nextId++, x: Math.random() * (W - PICKUP_R * 2), y: -PICKUP_R * 2 });
    }
    lastSpecialTime = now;
  }

  return {
    state: {
      active: !gameEnded,
      score,
      lastBulletTime,
      lastEnemyTime,
      lastSpecialTime,
      nextId,
      bullets: newBullets,
      enemies: finalEnemies,
      enemyBullets: newEnemyBullets,
      bombs: newBombs,
      pickups: finalPickups,
      stars: newStars,
      width: W,
      height: H,
    },
    shotFired,
    enemyKilled,
    pickupCollected,
    gameEnded,
  };
}
