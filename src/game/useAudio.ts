import { useCallback } from 'react';
import { useAudioPlayer } from 'expo-audio';

/*
 * Drop WAV/MP3 files into assets/sounds/ and uncomment the require() calls.
 * Suggested free sources: freesound.org, mixkit.co
 *
 *   shoot.wav   – short laser blip
 *   explode.wav – enemy explosion
 *   pickup.wav  – coin / power-up chime
 *   gameover.wav – low rumble / defeat sting
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function useSafePlayer(source: any) {
  // Pass null when no asset is wired up yet — expo-audio accepts null gracefully
  return useAudioPlayer(source);
}

export function useAudio() {
  // Replace null with require('@/assets/sounds/shoot.wav') once you add the file
  const shootPlayer  = useSafePlayer(null);
  const explodePlayer = useSafePlayer(null);
  const pickupPlayer = useSafePlayer(null);
  const gameOverPlayer = useSafePlayer(null);

  const shoot = useCallback(() => {
    if (!shootPlayer) return;
    try { shootPlayer.seekTo(0); shootPlayer.play(); } catch { /* no file yet */ }
  }, [shootPlayer]);

  const explode = useCallback(() => {
    if (!explodePlayer) return;
    try { explodePlayer.seekTo(0); explodePlayer.play(); } catch { /* no file yet */ }
  }, [explodePlayer]);

  const pickup = useCallback(() => {
    if (!pickupPlayer) return;
    try { pickupPlayer.seekTo(0); pickupPlayer.play(); } catch { /* no file yet */ }
  }, [pickupPlayer]);

  const gameOver = useCallback(() => {
    if (!gameOverPlayer) return;
    try { gameOverPlayer.seekTo(0); gameOverPlayer.play(); } catch { /* no file yet */ }
  }, [gameOverPlayer]);

  return { shoot, explode, pickup, gameOver };
}
