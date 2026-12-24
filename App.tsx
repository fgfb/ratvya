import React from 'react';
import TryOnScreen from './src/screens/TryOnScreen';
import { sampleNecklaces } from './src/tryon/catalogue';

/**
 * RATVYA Phase 1 test harness.
 * No store, no recommendations — just the try-on module with sample
 * necklaces, exactly as the future e-store will embed it.
 */
export default function App() {
  const first = sampleNecklaces[0]!;
  return <TryOnScreen asset={first} switchableAssets={sampleNecklaces} />;
}
