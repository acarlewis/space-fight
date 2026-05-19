import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  score: number;
}

export function HUD({ score }: Props) {
  return (
    <View style={styles.container} pointerEvents="none">
      <Text style={styles.label}>
        SCORE: <Text style={styles.value}>{score}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 52,
    left: 20,
  },
  label: {
    color: '#00f2ff',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 3,
  },
  value: {
    color: '#ffffff',
  },
});
