import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

interface Props {
  visible: boolean;
  score: number;
  onRestart: () => void;
}

export function GameOverScreen({ visible, score, onRestart }: Props) {
  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>MISSION{'\n'}FAILED</Text>

        <Text style={styles.scoreLabel}>YOUR SCORE</Text>
        <Text style={styles.score}>{score}</Text>

        <TouchableOpacity
          style={styles.button}
          onPress={onRestart}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>RE-LAUNCH</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 48,
    paddingHorizontal: 56,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(0,242,255,0.3)',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: '#ff3131',
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
    lineHeight: 50,
  },
  scoreLabel: {
    color: '#aaa',
    fontSize: 16,
    marginTop: 16,
    letterSpacing: 2,
  },
  score: {
    color: '#ffffff',
    fontSize: 58,
    fontWeight: '900',
  },
  button: {
    marginTop: 28,
    backgroundColor: '#00f2ff',
    paddingHorizontal: 44,
    paddingVertical: 16,
    borderRadius: 50,
  },
  buttonText: {
    color: '#020205',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 2,
  },
});
