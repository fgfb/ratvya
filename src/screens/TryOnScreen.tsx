import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TryOnModuleProps } from '../tryon/types';

/**
 * Native (Android/iOS) try-on is a later stage: it will use VisionCamera
 * frame processors + native MediaPipe under this same module interface.
 * Phase 1 focuses on web.
 */
export default function TryOnScreen(_props: TryOnModuleProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>RATVYA</Text>
      <Text style={styles.tagline}>Jewellery, Reimagined.</Text>
      <Text style={styles.note}>
        Live try-on is available on web for now. Android and iOS engines
        arrive in the next stage.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#120e0a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  brand: { color: '#d4af37', fontSize: 34, letterSpacing: 8 },
  tagline: { color: '#f5ead6', fontSize: 16, fontStyle: 'italic', marginTop: 6 },
  note: { color: '#f5ead6', opacity: 0.8, textAlign: 'center', marginTop: 20 },
});
