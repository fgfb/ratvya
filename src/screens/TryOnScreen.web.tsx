import React, { useCallback, useEffect, useRef, useState } from 'react';
import { adapters } from '../tryon/catalogue';
import { evaluateAlignment } from '../tryon/guideFrame';
import { PlacementSmoother } from '../tryon/smoothing';
import type {
  AlignmentResult,
  BodyAnchors,
  OrnamentAsset,
  Placement,
  TryOnModuleProps,
} from '../tryon/types';

/**
 * RATVYA try-on module — web engine.
 * Live camera only (never a photo upload), guide frame first, ornament
 * placed once the customer is aligned. MediaPipe Pose tracking runs
 * on-device; if it cannot load, the module falls back to guide-frame
 * placement so the customer can still align manually.
 */
const h = React.createElement;

type CameraState = 'idle' | 'requesting' | 'live' | 'denied' | 'error';
type TrackingMode = 'loading' | 'mediapipe' | 'fallback';

const FALLBACK_ANCHORS: BodyAnchors = {
  nose: { x: 0.5, y: 0.34 },
  leftShoulder: { x: 0.72, y: 0.62 },
  rightShoulder: { x: 0.28, y: 0.62 },
};

function quadraticPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  t: number,
) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}


/** Resolve a Metro-bundled image source to a URI string (web). */
function imageUri(source: unknown): string | null {
  if (!source) return null;
  if (typeof source === 'string') return source;
  const obj = source as { uri?: string; default?: unknown };
  if (obj.uri) return obj.uri;
  if (obj.default) return imageUri(obj.default);
  return null;
}

function NecklaceOverlay({
  asset,
  placement,
  width,
  height,
  svgRef,
}: {
  asset: OrnamentAsset;
  placement: Placement | null;
  width: number;
  height: number;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) {
  if (!placement?.visible) return null;
  const { leftNeck, rightNeck, pendantCentre } = placement.points;
  if (!leftNeck || !rightNeck || !pendantCentre) return null;

  const uri = imageUri(asset.imageSource);
  if (uri && asset.imageAspect && asset.imageWidthCm) {
    // Placement only: uniform scale, aspect and shape untouched.
    // Width derives from the tracked neck span (leftNeck→rightNeck,
    // 12 cm in the adapter) scaled by the asset's worn width. The
    // image top is anchored 6 cm above the neck base so the open
    // chain ends tuck up at the sides of the neck (screenshot
    // 2026-12-28: ends floated on the T-shirt at the collarbones
    // when anchored at the neck base) and the drape rests on the
    // chest below.
    const neckSpanPx = Math.hypot(
      rightNeck.x - leftNeck.x,
      rightNeck.y - leftNeck.y,
    );
    const imgW = (asset.imageWidthCm / 12) * neckSpanPx;
    const imgH = imgW / asset.imageAspect;
    const neckBase = {
      x: (leftNeck.x + rightNeck.x) / 2,
      y: (leftNeck.y + rightNeck.y) / 2 - 6 * placement.pxPerCm,
    };
    const tiltDeg = (placement.rotationRad * 180) / Math.PI;
    // Centre the pendant, not the image box: a photographed drape is
    // rarely symmetric (Aurelia's pendant sits at 0.458 of the image
    // width), so box-centring left the pendant off the neck midpoint
    // and the chain ends asymmetric (screenshot 2026-12-28).
    const pendantCentreX = asset.imagePendantCentreX ?? 0.5;
    const imgX = neckBase.x - imgW * pendantCentreX;
    // Occlusion only: fade the top of the image so the open chain
    // ends disappear behind the neck instead of ending in a hard
    // cut-off at the collar. The top band holds only the two chain
    // ends (the centre is empty), so the drape and pendant stay
    // fully visible; size, shape and aspect are untouched.
    const fadeId = `ratvya-end-fade-${asset.id}`;
    return h(
      'svg',
      {
        ref: svgRef,
        viewBox: `0 0 ${width} ${height}`,
        style: {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        },
      },
      h(
        'defs',
        null,
        h(
          'linearGradient',
          {
            id: `${fadeId}-gradient`,
            gradientUnits: 'userSpaceOnUse',
            x1: 0,
            y1: neckBase.y,
            x2: 0,
            y2: neckBase.y + imgH,
          },
          h('stop', { offset: 0, stopColor: '#fff', stopOpacity: 0 }),
          h('stop', { offset: 0.16, stopColor: '#fff', stopOpacity: 1 }),
          h('stop', { offset: 1, stopColor: '#fff', stopOpacity: 1 }),
        ),
        h(
          'mask',
          {
            id: fadeId,
            maskUnits: 'userSpaceOnUse',
            x: imgX,
            y: neckBase.y,
            width: imgW,
            height: imgH,
          },
          h('rect', {
            x: imgX,
            y: neckBase.y,
            width: imgW,
            height: imgH,
            fill: `url(#${fadeId}-gradient)`,
          }),
        ),
      ),
      h(
        'g',
        { transform: `rotate(${tiltDeg} ${neckBase.x} ${neckBase.y})` },
        h('image', {
          href: uri,
          x: imgX,
          y: neckBase.y,
          width: imgW,
          height: imgH,
          preserveAspectRatio: 'xMidYMid meet',
          mask: `url(#${fadeId})`,
        }),
      ),
    );
  }

  const control = {
    x: pendantCentre.x,
    y: 2 * pendantCentre.y - (leftNeck.y + rightNeck.y) / 2,
  };
  const chainPath = `M ${leftNeck.x} ${leftNeck.y} Q ${control.x} ${control.y} ${rightNeck.x} ${rightNeck.y}`;
  const thicknessPx = Math.max(
    1.5,
    ((asset.dimensions.chainThicknessMm ?? 1.2) / 10) * placement.pxPerCm,
  );
  const pendantWPx = ((asset.dimensions.pendantWidthMm ?? 14) / 10) * placement.pxPerCm;
  const pendantHPx = ((asset.dimensions.pendantHeightMm ?? 20) / 10) * placement.pxPerCm;
  const dropPx = ((asset.dimensions.dropMm ?? 0) / 10) * placement.pxPerCm;
  const px = pendantCentre.x;
  const py = pendantCentre.y + dropPx + pendantHPx / 2;
  const { style } = asset;

  const beads = style.beaded
    ? Array.from({ length: 25 }, (_, i) => {
        const p = quadraticPoint(leftNeck, control, rightNeck, i / 24);
        return h('circle', {
          key: i,
          cx: p.x,
          cy: p.y,
          r: Math.max(2, thicknessPx * 1.6),
          fill: style.metal,
          stroke: style.metalDark,
          strokeWidth: 0.6,
        });
      })
    : null;

  let pendant: React.ReactNode = null;
  if (style.pendant === 'teardrop') {
    pendant = h(
      'g',
      null,
      h('path', {
        d: `M ${px} ${py - pendantHPx / 2} C ${px - pendantWPx / 2} ${py} ${px - pendantWPx / 3} ${py + pendantHPx / 2} ${px} ${py + pendantHPx / 2} C ${px + pendantWPx / 3} ${py + pendantHPx / 2} ${px + pendantWPx / 2} ${py} ${px} ${py - pendantHPx / 2} Z`,
        fill: style.metal,
        stroke: style.metalDark,
        strokeWidth: 1.5,
      }),
      h('ellipse', {
        cx: px,
        cy: py + pendantHPx * 0.08,
        rx: pendantWPx * 0.28,
        ry: pendantHPx * 0.3,
        fill: style.gem ?? style.metalDark,
      }),
    );
  } else if (style.pendant === 'round') {
    pendant = h(
      'g',
      null,
      h('circle', {
        cx: px,
        cy: py,
        r: pendantWPx / 2,
        fill: style.gem ?? '#fff',
        stroke: style.metalDark,
        strokeWidth: 2,
      }),
      h('circle', {
        cx: px - pendantWPx * 0.15,
        cy: py - pendantHPx * 0.15,
        r: pendantWPx * 0.14,
        fill: '#ffffff',
        opacity: 0.85,
      }),
    );
  } else if (style.pendant === 'oval') {
    pendant = h(
      'g',
      null,
      h('ellipse', {
        cx: px,
        cy: py,
        rx: pendantWPx / 2,
        ry: pendantHPx / 2,
        fill: style.metal,
        stroke: style.metalDark,
        strokeWidth: 2,
      }),
      h('ellipse', {
        cx: px,
        cy: py,
        rx: pendantWPx * 0.28,
        ry: pendantHPx * 0.3,
        fill: style.gem ?? style.metalDark,
      }),
    );
  }

  return h(
    'svg',
    {
      ref: svgRef,
      viewBox: `0 0 ${width} ${height}`,
      style: {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      },
    },
    h('path', {
      d: chainPath,
      fill: 'none',
      stroke: style.metalDark,
      strokeWidth: thicknessPx + 1.2,
      strokeLinecap: 'round',
      opacity: 0.55,
    }),
    h('path', {
      d: chainPath,
      fill: 'none',
      stroke: style.metal,
      strokeWidth: thicknessPx,
      strokeLinecap: 'round',
    }),
    beads,
    pendant,
  );
}

function GuideFrame({ aligned }: { aligned: boolean }) {
  const colour = aligned ? '#7ee2a8' : 'rgba(255,255,255,0.75)';
  return h(
    'svg',
    {
      viewBox: '0 0 100 100',
      preserveAspectRatio: 'none',
      style: {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        // Guide (face oval + shoulder arc) stays for alignment, then
        // fades out once perfect so it never cuts across the jewellery.
        // It fades back in if the customer drifts out of alignment.
        opacity: aligned ? 0 : 1,
        transition: 'opacity 0.6s ease',
      },
    },
    h('ellipse', {
      cx: 50,
      cy: 32,
      rx: 17,
      ry: 21,
      fill: 'none',
      stroke: colour,
      strokeWidth: 0.5,
      strokeDasharray: '2 1.6',
    }),
    h('path', {
      d: 'M 18 88 Q 22 62 50 60 Q 78 62 82 88',
      fill: 'none',
      stroke: colour,
      strokeWidth: 0.5,
      strokeDasharray: '2 1.6',
    }),
  );
}

export default function TryOnScreen(props: TryOnModuleProps) {
  const assets = props.switchableAssets ?? [props.asset];
  const [asset, setAsset] = useState<OrnamentAsset>(props.asset);
  const [camera, setCamera] = useState<CameraState>('idle');
  const [tracking, setTracking] = useState<TrackingMode>('loading');
  const [alignment, setAlignment] = useState<AlignmentResult>({
    state: 'no-person',
    prompt: 'Position your face, shoulders and neck inside the frame',
    score: 0,
  });
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [frame, setFrame] = useState({ width: 720, height: 960 });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<any>(null);
  const rafRef = useRef<number>(0);
  const smootherRef = useRef(new PlacementSmoother());
  const assetRef = useRef(asset);
  assetRef.current = asset;

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    smootherRef.current.reset();
    setPlacement(null);
    setCamera('idle');
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const runLoop = useCallback(() => {
    const tick = () => {
      const video = videoRef.current;
      const stage = stageRef.current;
      if (video && stage && video.readyState >= 2) {
        const rect = stage.getBoundingClientRect();
        const size = { width: rect.width, height: rect.height };
        setFrame((prev) =>
          Math.abs(prev.width - size.width) > 2 ? size : prev,
        );

        let anchors: BodyAnchors = FALLBACK_ANCHORS;
        const landmarker = landmarkerRef.current;
        if (landmarker) {
          try {
            const result = landmarker.detectForVideo(video, performance.now());
            const lm = result?.landmarks?.[0];
            if (lm) {
              anchors = {
                nose: lm[0],
                leftShoulder: lm[11],
                rightShoulder: lm[12],
                leftHip: lm[23],
                rightHip: lm[24],
                raw: lm,
              };
            }
          } catch {
            /* keep fallback anchors for this frame */
          }
        }

        setAlignment(evaluateAlignment(anchors));
        const adapter = adapters[assetRef.current.category];
        const raw = adapter.computePlacement(assetRef.current, anchors, size);
        setPlacement(smootherRef.current.smooth(raw));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startCamera = useCallback(async () => {
    setCamera('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamera('live');

      // On-device tracking; graceful guide-frame fallback if unavailable.
      // MediaPipe is loaded from CDN at runtime: its ESM bundle cannot be
      // processed by Metro, and the model/wasm are remote assets anyway.
      try {
        const importEsm = new Function('url', 'return import(url)') as (
          url: string,
        ) => Promise<any>;
        const vision: any = await importEsm(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs',
        );
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm',
        );
        landmarkerRef.current = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
        setTracking('mediapipe');
      } catch {
        landmarkerRef.current = null;
        setTracking('fallback');
      }
      runLoop();
    } catch (err: any) {
      setCamera(err?.name === 'NotAllowedError' ? 'denied' : 'error');
    }
  }, [runLoop]);

  const takeSnapshot = useCallback(async () => {
    const video = videoRef.current;
    const svg = svgRef.current;
    if (!video || !svg) return;
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    // An SVG loaded as an <img> cannot fetch external files, so embed
    // the necklace PNG as a data URI in a clone before serialising.
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const imgEl = clone.querySelector('image');
    const href = imgEl?.getAttribute('href');
    if (imgEl && href && !href.startsWith('data:')) {
      try {
        const blob = await (await fetch(href)).blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        imgEl.setAttribute('href', dataUrl);
      } catch {
        // Snapshot still saves the camera frame if embedding fails.
      }
    }
    const svgText = new XMLSerializer().serializeToString(clone);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/png');
      props.callbacks?.onSnapshot?.(url);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ratvya-${asset.id}.png`;
      a.click();
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  }, [asset, frame, props.callbacks]);

  const aligned = alignment.state === 'aligned' || tracking === 'fallback';

  return h(
    'div',
    {
      style: {
        minHeight: '100vh',
        background: '#120e0a',
        color: '#f5ead6',
        fontFamily: 'Georgia, "Times New Roman", serif',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '20px 16px 32px',
        boxSizing: 'border-box',
      },
    },
    h(
      'header',
      { style: { textAlign: 'center', marginBottom: 16 } },
      h('div', { style: { fontSize: 34, letterSpacing: 8, color: '#d4af37' } }, 'RATVYA'),
      h('div', { style: { fontSize: 15, fontStyle: 'italic', marginTop: 4 } },
        'Jewellery, Reimagined.'),
      h('div', { style: { fontSize: 12, letterSpacing: 3, opacity: 0.75, marginTop: 4 } },
        'DISCOVER. VISUALISE. EXPERIENCE.'),
    ),

    h(
      'div',
      {
        ref: stageRef,
        style: {
          position: 'relative',
          width: 'min(92vw, 520px)',
          aspectRatio: '3 / 4',
          background: '#1d1710',
          borderRadius: 20,
          overflow: 'hidden',
          border: '1px solid rgba(212,175,55,0.45)',
        },
      },
      h('video', {
        ref: videoRef,
        playsInline: true,
        muted: true,
        style: {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scaleX(-1)',
          display: camera === 'live' ? 'block' : 'none',
        },
      }),
      camera === 'live'
        ? h(GuideFrame, { aligned: aligned && tracking !== 'fallback' })
        : null,
      camera === 'live'
        ? h(NecklaceOverlay, {
            asset,
            placement,
            width: frame.width,
            height: frame.height,
            svgRef,
          })
        : null,
      camera === 'live'
        ? h(
            'div',
            {
              style: {
                position: 'absolute',
                top: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                background: aligned ? 'rgba(20,83,45,0.85)' : 'rgba(0,0,0,0.65)',
                padding: '8px 16px',
                borderRadius: 999,
                fontSize: 14,
                whiteSpace: 'nowrap',
              },
            },
            tracking === 'fallback'
              ? 'Align your face and shoulders in the frame'
              : alignment.prompt,
          )
        : h(
            'div',
            {
              style: {
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                padding: 24,
                textAlign: 'center',
              },
            },
            h('div', { style: { fontSize: 19 } },
              camera === 'denied'
                ? 'Camera permission was denied. Allow camera access to try on live.'
                : camera === 'error'
                  ? 'Camera could not be opened on this device.'
                  : `Try on the ${asset.name} live` ),
            h('div', { style: { fontSize: 14, opacity: 0.8 } },
              'Your camera stays on your device — nothing is uploaded.'),
            h(
              'button',
              {
                onClick: startCamera,
                disabled: camera === 'requesting',
                style: {
                  background: '#d4af37',
                  color: '#120e0a',
                  border: 'none',
                  borderRadius: 999,
                  padding: '13px 30px',
                  fontSize: 16,
                  fontWeight: 700,
                  cursor: 'pointer',
                },
              },
              camera === 'requesting' ? 'Opening camera…' : 'Open camera & try on',
            ),
          ),
    ),

    h(
      'div',
      { style: { marginTop: 18, textAlign: 'center' } },
      h('div', { style: { fontSize: 18 } }, asset.name),
      h('div', { style: { fontSize: 13, opacity: 0.8, marginTop: 3 } },
        `${asset.dimensions.chainLengthCm} cm chain · pendant ${asset.dimensions.pendantWidthMm} × ${asset.dimensions.pendantHeightMm} mm`),
      tracking === 'fallback' && camera === 'live'
        ? h('div', { style: { fontSize: 12, opacity: 0.65, marginTop: 4 } },
            'Guide-frame mode (tracking unavailable on this device)')
        : null,
    ),

    h(
      'div',
      {
        style: {
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'center',
          marginTop: 16,
        },
      },
      assets.map((a) =>
        h(
          'button',
          {
            key: a.id,
            onClick: () => {
              setAsset(a);
              smootherRef.current.reset();
              props.callbacks?.onAssetChange?.(a.id);
            },
            style: {
              background: a.id === asset.id ? '#d4af37' : 'transparent',
              color: a.id === asset.id ? '#120e0a' : '#f5ead6',
              border: '1px solid rgba(212,175,55,0.7)',
              borderRadius: 999,
              padding: '9px 18px',
              fontSize: 14,
              cursor: 'pointer',
            },
          },
          a.name,
        ),
      ),
    ),

    camera === 'live'
      ? h(
          'div',
          { style: { display: 'flex', gap: 10, marginTop: 16 } },
          h(
            'button',
            {
              onClick: takeSnapshot,
              style: {
                background: 'transparent',
                color: '#f5ead6',
                border: '1px solid rgba(245,234,214,0.6)',
                borderRadius: 999,
                padding: '9px 20px',
                cursor: 'pointer',
              },
            },
            'Save photo',
          ),
          h(
            'button',
            {
              onClick: stopCamera,
              style: {
                background: 'transparent',
                color: '#f5ead6',
                border: '1px solid rgba(245,234,214,0.6)',
                borderRadius: 999,
                padding: '9px 20px',
                cursor: 'pointer',
              },
            },
            'Close camera',
          ),
        )
      : null,

    h('footer', { style: { marginTop: 26, fontSize: 11, letterSpacing: 3, opacity: 0.55 } },
      'THE FUTURE OF JEWELLERY RETAIL'),
  );
}
