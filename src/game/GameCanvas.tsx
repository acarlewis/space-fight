import React from 'react';
import { StyleSheet } from 'react-native';
import { Canvas, Fill, Path, Skia } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type {
  GameState,
  StarData,
  BulletData,
  EnemyData,
  EnemyBulletData,
  BombData,
  PickupData,
} from './types';
import {
  PLAYER_W,
  PLAYER_H,
  PLAYER_Y_FROM_BOTTOM,
  BULLET_W,
  BULLET_H,
  ENEMY_W,
  ENEMY_H,
  ENEMY_BULLET_W,
  ENEMY_BULLET_H,
  BOMB_R,
  PICKUP_R,
  PLAYER_COLOR,
  BULLET_COLOR,
  ENEMY_COLORS,
  ENEMY_BULLET_COLOR,
  BOMB_COLOR,
  PICKUP_COLOR,
} from './constants';

// ─────────────────────────── path builders (worklets) ────────────────────────

function buildStarsPath(stars: StarData[]) {
  'worklet';
  const path = Skia.Path.Make();
  for (const s of stars) {
    const sz = s.size < 1 ? 1 : s.size;
    path.addRect(Skia.XYWHRect(s.x, s.y, sz, sz));
  }
  return path;
}

function buildPlayerPath(px: number, py: number) {
  'worklet';
  const w = PLAYER_W;
  const h = PLAYER_H;
  const cx = px + w / 2;
  const path = Skia.Path.Make();
  path.moveTo(cx, py);                              // nose tip (up)
  path.lineTo(px + w, py + h);                     // bottom-right wing
  path.lineTo(px + (3 * w) / 4, py + (2 * h) / 3); // inner-right notch
  path.lineTo(px + w / 4, py + (2 * h) / 3);       // inner-left notch
  path.lineTo(px, py + h);                         // bottom-left wing
  path.close();
  return path;
}

function buildBulletsPath(bullets: BulletData[]) {
  'worklet';
  const path = Skia.Path.Make();
  for (const b of bullets) {
    path.addRect(Skia.XYWHRect(b.x, b.y, BULLET_W, BULLET_H));
  }
  return path;
}

// One path per enemy colour — called with a specific colorIdx to group enemies
function buildEnemyColorPath(enemies: EnemyData[], colorIdx: number) {
  'worklet';
  const path = Skia.Path.Make();
  for (const e of enemies) {
    if (e.colorIdx !== colorIdx) continue;
    const w = ENEMY_W;
    const h = ENEMY_H;
    const cx = e.x + w / 2;
    path.moveTo(cx, e.y + h);                       // nose tip (down)
    path.lineTo(e.x + w, e.y);                      // top-right wing
    path.lineTo(e.x + (3 * w) / 4, e.y + h / 3);   // inner-right notch
    path.lineTo(e.x + w / 4, e.y + h / 3);          // inner-left notch
    path.lineTo(e.x, e.y);                          // top-left wing
    path.close();
  }
  return path;
}

function buildEnemyBulletsPath(bullets: EnemyBulletData[]) {
  'worklet';
  const path = Skia.Path.Make();
  for (const b of bullets) {
    path.addRect(Skia.XYWHRect(b.x, b.y, ENEMY_BULLET_W, ENEMY_BULLET_H));
  }
  return path;
}

function buildBombsPath(bombs: BombData[]) {
  'worklet';
  const path = Skia.Path.Make();
  for (const bm of bombs) {
    path.addCircle(bm.x + BOMB_R, bm.y + BOMB_R, BOMB_R);
  }
  return path;
}

function buildPickupsPath(pickups: PickupData[]) {
  'worklet';
  const path = Skia.Path.Make();
  for (const pk of pickups) {
    path.addCircle(pk.x + PICKUP_R, pk.y + PICKUP_R, PICKUP_R);
  }
  return path;
}

// ─────────────────────────────── component ───────────────────────────────────

interface Props {
  gameState: SharedValue<GameState>;
  playerX: SharedValue<number>;
  width: number;
  height: number;
}

export function GameCanvas({ gameState, playerX, width, height }: Props) {
  // Stars
  const starsPath = useDerivedValue(() => {
    'worklet';
    return buildStarsPath(gameState.value.stars);
  });

  // Player ship (invisible when game over)
  const playerPath = useDerivedValue(() => {
    'worklet';
    const gs = gameState.value;
    if (!gs.active) return Skia.Path.Make();
    return buildPlayerPath(playerX.value, gs.height - PLAYER_Y_FROM_BOTTOM);
  });

  // Player bullets
  const bulletsPath = useDerivedValue(() => {
    'worklet';
    return buildBulletsPath(gameState.value.bullets);
  });

  // Enemy ships — 6 colours, 6 static hooks (Rules of Hooks: no loop allowed)
  const ep0 = useDerivedValue(() => { 'worklet'; return buildEnemyColorPath(gameState.value.enemies, 0); });
  const ep1 = useDerivedValue(() => { 'worklet'; return buildEnemyColorPath(gameState.value.enemies, 1); });
  const ep2 = useDerivedValue(() => { 'worklet'; return buildEnemyColorPath(gameState.value.enemies, 2); });
  const ep3 = useDerivedValue(() => { 'worklet'; return buildEnemyColorPath(gameState.value.enemies, 3); });
  const ep4 = useDerivedValue(() => { 'worklet'; return buildEnemyColorPath(gameState.value.enemies, 4); });
  const ep5 = useDerivedValue(() => { 'worklet'; return buildEnemyColorPath(gameState.value.enemies, 5); });

  // Enemy bullets
  const enemyBulletsPath = useDerivedValue(() => {
    'worklet';
    return buildEnemyBulletsPath(gameState.value.enemyBullets);
  });

  // Hazards
  const bombsPath = useDerivedValue(() => {
    'worklet';
    return buildBombsPath(gameState.value.bombs);
  });

  // Collectibles
  const pickupsPath = useDerivedValue(() => {
    'worklet';
    return buildPickupsPath(gameState.value.pickups);
  });

  return (
    <Canvas style={[styles.canvas, { width, height }]}>
      {/* Space background */}
      <Fill color="#020205" />

      {/* Starfield */}
      <Path path={starsPath} color="white" />

      {/* Player ship */}
      <Path path={playerPath} color={PLAYER_COLOR} style="fill" />

      {/* Player bullets */}
      <Path path={bulletsPath} color={BULLET_COLOR} />

      {/* Enemy ships — one draw call per colour */}
      <Path path={ep0} color={ENEMY_COLORS[0]} />
      <Path path={ep1} color={ENEMY_COLORS[1]} />
      <Path path={ep2} color={ENEMY_COLORS[2]} />
      <Path path={ep3} color={ENEMY_COLORS[3]} />
      <Path path={ep4} color={ENEMY_COLORS[4]} />
      <Path path={ep5} color={ENEMY_COLORS[5]} />

      {/* Enemy bullets */}
      <Path path={enemyBulletsPath} color={ENEMY_BULLET_COLOR} />

      {/* Bombs (red circles) */}
      <Path path={bombsPath} color={BOMB_COLOR} />

      {/* Pickups (gold circles) */}
      <Path path={pickupsPath} color={PICKUP_COLOR} />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
