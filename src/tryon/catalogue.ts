import type { OrnamentAdapter, OrnamentAsset, OrnamentCategory } from './types';
import { necklaceAdapter } from './adapters/necklace';
import {
  earringsAdapter,
  fingerRingAdapter,
  goldenBeltAdapter,
  nosePinAdapter,
} from './adapters/stubs';

const aureliaPendantPng = require('../../assets/necklaces/aurelia-pendant.png');
const diamondLeafPng = require('../../assets/necklaces/diamond-leaf.png');
const royalPendantPng = require('../../assets/necklaces/royal-pendant.png');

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
 * and pendant size are to scale. Transparent PNG assets with the
 * definitive worn curve live in assets/necklaces/ (see SOURCES.md).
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
    assetUri: 'assets/necklaces/aurelia-pendant.png',
    imageSource: aureliaPendantPng,
    imageAspect: 1.059,
    imageWidthCm: 17,
    imagePendantCentreX: 0.458,
    style: { metal: '#d4af37', metalDark: '#9a7b24', gem: '#7a1f2b', pendant: 'teardrop' },
  },
  {
    id: 'sample-diamond-leaf',
    category: 'necklace',
    name: 'Diamond Leaf',
    dimensions: {
      chainLengthCm: 40,
      pendantWidthMm: 10,
      pendantHeightMm: 10,
      chainThicknessMm: 1.0,
      dropMm: 3,
    },
    assetUri: 'assets/necklaces/diamond-leaf.png',
    imageSource: diamondLeafPng,
    imageAspect: 0.503,
    imageWidthCm: 8,
    imagePendantCentreX: 0.489,
    style: { metal: '#e8e8ec', metalDark: '#a8a8b3', gem: '#dfe9f5', pendant: 'round' },
  },
  {
    id: 'sample-royal-pendant',
    category: 'necklace',
    name: 'Royal Pendant',
    dimensions: {
      chainLengthCm: 55,
      pendantWidthMm: 22,
      pendantHeightMm: 28,
      chainThicknessMm: 2.4,
      dropMm: 10,
    },
    assetUri: 'assets/necklaces/royal-pendant.png',
    imageSource: royalPendantPng,
    imageAspect: 0.396,
    imageWidthCm: 8.5,
    imagePendantCentreX: 0.49,
    style: {
      metal: '#c9971c',
      metalDark: '#8a6508',
      gem: '#14532d',
      pendant: 'oval',
      beaded: true,
    },
  },
];
