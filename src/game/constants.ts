// Player
export const PLAYER_W = 55;
export const PLAYER_H = 65;
export const PLAYER_Y_FROM_BOTTOM = 120;

// Player bullets
export const BULLET_W = 6;
export const BULLET_H = 20;
export const BULLET_SPEED = 15;
export const BULLET_INTERVAL = 180; // ms between auto-shots

// Enemies
export const ENEMY_W = 50;
export const ENEMY_H = 50;
export const ENEMY_SPAWN_INTERVAL = 800; // ms between spawns
export const ENEMY_SHOOT_INTERVAL = 1500; // ms between enemy shots

// Enemy bullets
export const ENEMY_BULLET_W = 5;
export const ENEMY_BULLET_H = 12;
export const ENEMY_BULLET_SPEED = 7;

// Hazards
export const BOMB_R = 15;
export const BOMB_SPEED = 5;

// Pickups
export const PICKUP_R = 12;
export const PICKUP_SPEED = 4;
export const SPECIAL_SPAWN_INTERVAL = 2000; // ms between bomb/pickup spawns

// Stars
export const STAR_COUNT = 120;

// Scoring
export const SCORE_PER_ENEMY = 10;
export const SCORE_PER_PICKUP = 50;

// Colours
export const ENEMY_COLORS = [
  '#FF3131',
  '#FFFB00',
  '#42FF00',
  '#FF00FF',
  '#00FFFF',
  '#FF9300',
] as const;

export const PLAYER_COLOR = '#00D2FF';
export const BULLET_COLOR = '#00FFFF';
export const ENEMY_BULLET_COLOR = '#FF6600';
export const BOMB_COLOR = '#FF0000';
export const PICKUP_COLOR = '#FFD700';
