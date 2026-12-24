import type { OrnamentAdapter, OrnamentAsset, OrnamentCategory } from './types';
import { necklaceAdapter } from './adapters/necklace';
import {
  earringsAdapter,
  fingerRingAdapter,
  goldenBeltAdapter,
  nosePinAdapter,
} from './adapters/stubs';

export const adapters: Record<OrnamentCategory, OrnamentAdapter> = {
  necklace: necklaceAdapter,
  earrings: earringsAdapter,
  'nose-pin': nosePinAdapter,
  'finger-ring': fingerRingAdapter,
  'golden-belt': goldenBeltAdapter,
};

/**
 * Phase 1 sample necklaces. Real inventory replaces these via the
 * e-store plug-in interface; each carries true dimensions so placement
 * and pendant size are to scale. Transparent SVG assets with the
 * definitive worn curve live in assets/necklaces/.
 */
export const sampleNecklaces: OrnamentAsset[] = [
  {
    id: 'sample-aurelia-pendant',
    category: 'necklace',
    name: 'Aurelia Pendant',
    dimensions: {
      chainLengthCm: 45,
      pendantWidthMm: 14,
      pendantHeightMm: 20,
      chainThicknessMm: 1.2,
      dropMm: 6,
    },
    assetUri: 'assets/necklaces/aurelia-pendant.svg',
    style: { metal: '#d4af37', metalDark: '#9a7b24', gem: '#7a1f2b', pendant: 'teardrop' },
  },
  {
    id: 'sample-solitaire-round',
    category: 'necklace',
    name: 'Solitaire Round',
    dimensions: {
      chainLengthCm: 40,
      pendantWidthMm: 10,
      pendantHeightMm: 10,
      chainThicknessMm: 1.0,
      dropMm: 3,
    },
    assetUri: 'assets/necklaces/solitaire-round.svg',
    style: { metal: '#e8e8ec', metalDark: '#a8a8b3', gem: '#dfe9f5', pendant: 'round' },
  },
  {
    id: 'sample-temple-beads',
    category: 'necklace',
    name: 'Temple Beads',
    dimensions: {
      chainLengthCm: 55,
      pendantWidthMm: 22,
      pendantHeightMm: 28,
      chainThicknessMm: 2.4,
      dropMm: 10,
    },
    assetUri: 'assets/necklaces/temple-beads.svg',
    style: {
      metal: '#c9971c',
      metalDark: '#8a6508',
      gem: '#14532d',
      pendant: 'oval',
      beaded: true,
    },
  },
];
