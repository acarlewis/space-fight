import React, { useState, useCallback } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import {
  useSharedValue,
  useFrameCallback,
  useAnimatedReaction,
  runOnJS,
} from 'react-native-reanimated';

import { GameCanvas } from './GameCanvas';
import { HUD } from './HUD';
import { GameOverScreen } from './GameOverScreen';
import { useAudio } from './useAudio';
import { createInitialState, updateGame } from './gameLogic';
import { PLAYER_W } from './constants';
import type { GameState } from './types';

export default function GameScreen() {
  const { width, height } = useWindowDimensions();
  const audio = useAudio();

  // ─── React state (JS thread) — only for HUD and game-over overlay ────────
  const [score, setScore] = useState(0);
  const [gameActive, setGameActive] = useState(true);
  const [finalScore, setFinalScore] = useState(0);

  // ─── Shared values (UI thread) — game state + player position ────────────
  const gameState = useSharedValue<GameState>(createInitialState(width, height));
  const playerX   = useSharedValue(width / 2 - PLAYER_W / 2);

  // ─── Touch: horizontal drag tracks the player ship ───────────────────────
  const touchGesture = Gesture.Pan()
    .minPointers(1)
    .enabled(gameActive) // release touches when game over so the button works
    .onBegin(e => {
      'worklet';
      const clamped = Math.max(0, Math.min(e.x - PLAYER_W / 2, width - PLAYER_W));
      playerX.value = clamped;
    })
    .onUpdate(e => {
      'worklet';
      const clamped = Math.max(0, Math.min(e.x - PLAYER_W / 2, width - PLAYER_W));
      playerX.value = clamped;
    });

  // ─── 60 fps game loop (UI thread worklet) ─────────────────────────────────
  useFrameCallback(info => {
    'worklet';
    const gs = gameState.value;
    if (!gs.active) return;

    const result = updateGame(gs, info.timestamp, playerX.value);
    gameState.value = result.state;

    // Trigger JS-thread callbacks for audio (runOnJS is cheap, async)
    if (result.shotFired)       runOnJS(audio.shoot)();
    if (result.enemyKilled)     runOnJS(audio.explode)();
    if (result.pickupCollected) runOnJS(audio.pickup)();
  });

  // ─── Sync score to React state ────────────────────────────────────────────
  useAnimatedReaction(
    () => gameState.value.score,
    (current, prev) => {
      if (current !== prev) runOnJS(setScore)(current);
    },
  );

  // ─── Detect game-over transition ─────────────────────────────────────────
  useAnimatedReaction(
    () => gameState.value.active,
    (active, prevActive) => {
      if (prevActive && !active) {
        const s = gameState.value.score;
        runOnJS(setGameActive)(false);
        runOnJS(setFinalScore)(s);
        runOnJS(audio.gameOver)();
      }
    },
  );

  // ─── Restart: reset everything ────────────────────────────────────────────
  const handleRestart = useCallback(() => {
    gameState.value = createInitialState(width, height);
    playerX.value   = width / 2 - PLAYER_W / 2;
    setScore(0);
    setFinalScore(0);
    setGameActive(true);
  }, [width, height, gameState, playerX]);

  return (
    <GestureDetector gesture={touchGesture}>
      <View style={styles.root}>
        {/* Skia canvas — all game objects drawn here at 60 fps */}
        <GameCanvas
          gameState={gameState}
          playerX={playerX}
          width={width}
          height={height}
        />

        {/* React-Native overlay: score display */}
        <HUD score={score} />

        {/* React-Native overlay: game-over screen + restart button */}
        <GameOverScreen
          visible={!gameActive}
          score={finalScore}
          onRestart={handleRestart}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#020205',
  },
});
