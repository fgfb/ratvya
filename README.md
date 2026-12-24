# RATVYA

**Jewellery, Reimagined. Discover. Visualise. Experience.**
*The future of jewellery retail.*

Phase 1: a standalone live-camera ornament try-on module, built with Expo,
web-first. Necklaces first; the engine is generic so earrings, nose pins,
finger rings, golden belts and more plug in later. No store functionality
yet — this module will be embedded in the e-store when that is built.

## Run locally

```bash
cd ratvya-app
npm install
npm run web        # Expo dev server for web
```

Then open the printed URL (usually http://localhost:8081) in a browser,
tap **Open camera & try on**, allow camera permission, and align your
face, shoulders and neck inside the guide frame. Switch between the three
sample necklaces without closing the camera. Camera access requires
`localhost` or HTTPS.

Production web build:

```bash
npm run export:web   # outputs dist/
npm run serve:web    # serves dist/ on http://localhost:8080
npm run typecheck
```

## How it works

- **Live camera only** — never a photo upload. Video stays on-device.
- **Guide frame** — the customer moves the phone closer/farther until
  face, shoulders and neck fit the frame; prompts guide alignment.
  No recommendations, no face-shape analysis.
- **Tracking** — MediaPipe Pose Landmarker runs on-device in the browser,
  loaded from CDN at runtime (its ESM bundle cannot be processed by
  Metro; model/wasm are remote assets). If it cannot load, the module
  falls back to guide-frame placement.
- **Placement by dimensions** — scale is estimated from shoulder span;
  chain drop comes from the real chain length and the pendant is drawn
  at its true millimetre size. Placement is smoothed to avoid jitter.
- **Assets** — transparent-background SVG with the definitive worn
  curve (`assets/necklaces/`). Real inventory photos will be prepared
  by the shop-owner upload pipeline (separate task).

## Architecture

```
App.tsx                          Phase 1 test harness (sample necklaces)
src/tryon/types.ts               Shared core types + adapter contract
src/tryon/guideFrame.ts          Guide-frame alignment evaluation
src/tryon/smoothing.ts           Placement smoothing (anti-jitter)
src/tryon/catalogue.ts           Sample assets + adapter registry
src/tryon/adapters/necklace.ts   Necklace adapter (implemented)
src/tryon/adapters/stubs.ts      Earrings / nose pin / ring / belt (stubs)
src/screens/TryOnScreen.web.tsx  Web engine: camera + MediaPipe + overlay
src/screens/TryOnScreen.tsx      Native placeholder (later stage)
assets/necklaces/*.svg           Transparent sample necklace assets
```

One generic engine, category adapters: the core owns camera, guide
frame, tracking, smoothing and the asset/dimensions schema; each
ornament category implements `OrnamentAdapter.computePlacement`.

## E-store plug-in interface

```tsx
import TryOnScreen from './src/screens/TryOnScreen';

<TryOnScreen
  asset={selectedProduct}              // OrnamentAsset with dimensions
  switchableAssets={similarProducts}   // optional in-camera switching
  callbacks={{
    onClose: () => navigateBack(),
    onSnapshot: (pngDataUrl) => shareOrSave(pngDataUrl),
    onAssetChange: (id) => track(id),
  }}
/>
```

## Next steps

1. Test placement on real phones; tune scale/drop constants.
2. Shop-owner upload pipeline: guided photo → background removal →
   worn-curve asset + dimensions (separate task).
3. Android/iOS engines: VisionCamera + native MediaPipe, custom Expo
   development build (not Expo Go).
4. Earrings adapter, then nose pin, finger ring, golden belt.
5. Embed in the e-store; secure domains when ready.

## CI and GitHub Pages

- Every push to `main` (and every pull request) runs the **CI** workflow: `npm ci`, typecheck, and a web export build check.
- Every push to `main` also runs **Deploy to GitHub Pages**, publishing the web build to https://fgfb.github.io/ratvya/
- The Expo `experiments.baseUrl` is set to `/ratvya` so assets resolve under the GitHub Pages project path. Remove/adjust it when serving from a custom domain root.
