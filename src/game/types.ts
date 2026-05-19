export interface StarData {
  x: number;
  y: number;
  size: number;
  speed: number;
}

export interface BulletData {
  id: number;
  x: number;
  y: number;
}

export interface EnemyData {
  id: number;
  x: number;
  y: number;
  colorIdx: number;
  speed: number;
  lastShot: number;
}

export interface EnemyBulletData {
  id: number;
  x: number;
  y: number;
}

export interface BombData {
  id: number;
  x: number;
  y: number;
}

export interface PickupData {
  id: number;
  x: number;
  y: number;
}

export interface GameState {
  active: boolean;
  score: number;
  lastBulletTime: number;
  lastEnemyTime: number;
  lastSpecialTime: number;
  nextId: number;
  bullets: BulletData[];
  enemies: EnemyData[];
  enemyBullets: EnemyBulletData[];
  bombs: BombData[];
  pickups: PickupData[];
  stars: StarData[];
  width: number;
  height: number;
}

export interface UpdateResult {
  state: GameState;
  shotFired: boolean;
  enemyKilled: boolean;
  pickupCollected: boolean;
  gameEnded: boolean;
}
