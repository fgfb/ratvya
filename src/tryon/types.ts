/**
 * RATVYA generic ornament try-on engine — shared core types.
 *
 * One engine, many ornament categories. The shared core owns the camera,
 * guide frame, body/face tracking, smoothing and the asset/dimensions
 * schema. Each category plugs in an {@link OrnamentAdapter} that knows
 * where that ornament anchors on the body and how it is drawn.
 *
 * Phase 1 implements only the necklace adapter. Earrings, nose pin,
 * finger ring and golden belt are declared here so the e-store and the
 * asset pipeline can be built against the final shape from day one.
 */

export type OrnamentCategory =
  | 'necklace'
  | 'earrings'
  | 'nose-pin'
  | 'finger-ring'
  | 'golden-belt';

/** Physical dimensions of a product, as supplied by the shop. */
export interface OrnamentDimensions {
  /** Chain / band length in centimetres (necklace, golden belt). */
  chainLengthCm?: number;
  /** Pendant / centrepiece width in millimetres. */
  pendantWidthMm?: number;
  /** Pendant / centrepiece height in millimetres. */
  pendantHeightMm?: number;
  /** Chain thickness in millimetres. */
  chainThicknessMm?: number;
  /** Extra drop below the chain curve in millimetres. */
  dropMm?: number;
  /** Ring inner diameter in millimetres (finger ring). */
  ringInnerDiameterMm?: number;
  /** Earring drop length in millimetres (earrings). */
  earringDropMm?: number;
}

/**
 * A try-on-ready product asset.
 * `assetUri` must be a transparent-background image (PNG/SVG) showing the
 * ornament in its definitive worn curve/shape, exactly as it sits on a
 * person. Sample assets in Phase 1 are drawn procedurally from `style`;
 * real inventory will supply photographed assets via the upload pipeline
 * (a separate task).
 */
export interface OrnamentAsset {
  id: string;
  category: OrnamentCategory;
  name: string;
  dimensions: OrnamentDimensions;
  assetUri?: string;
  /** Bundled transparent PNG (Metro require/import), when available. */
  imageSource?: unknown;
  /** Trimmed image width / height; rendering preserves this aspect. */
  imageAspect?: number;
  /** Real-world width the image spans when worn, in centimetres. */
  imageWidthCm?: number;
  /**
   * Pendant centre as a fraction of image width (0..1). A photographed
   * drape is rarely symmetric, so centring the image box can leave the
   * pendant off the neck centre; placement centres this point instead.
   */
  imagePendantCentreX?: number;
  style: NecklaceStyle;
}

export interface NecklaceStyle {
  metal: string;
  metalDark: string;
  gem?: string;
  pendant: 'teardrop' | 'round' | 'oval' | 'none';
  beaded?: boolean;
}

/** A normalised landmark in video-frame coordinates (0..1, unmirrored). */
export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

/** The body anchors the shared tracker exposes to adapters. */
export interface BodyAnchors {
  nose?: Landmark;
  leftShoulder?: Landmark;
  rightShoulder?: Landmark;
  leftHip?: Landmark;
  rightHip?: Landmark;
  /** Face/pose landmarks in MediaPipe order, when available. */
  raw?: Landmark[];
}

export type AlignmentState =
  | 'no-person'
  | 'move-closer'
  | 'move-farther'
  | 'centre-yourself'
  | 'straighten'
  | 'aligned';

export interface AlignmentResult {
  state: AlignmentState;
  prompt: string;
  /** 0..1, how well the customer sits inside the guide frame. */
  score: number;
}

/** Pixel-space placement an adapter computes for one frame. */
export interface Placement {
  /** Anchor points in display pixels (already mirrored for selfie view). */
  points: Record<string, { x: number; y: number }>;
  /** Estimated pixels per centimetre at the customer's distance. */
  pxPerCm: number;
  /** Rotation in radians, e.g. shoulder tilt for a necklace. */
  rotationRad: number;
  visible: boolean;
}

export interface FrameSize {
  width: number;
  height: number;
}

/**
 * Category adapter contract. Adding earrings / nose pin / ring / belt
 * later means implementing this interface — the camera, guide frame,
 * tracking and smoothing in the core do not change.
 */
export interface OrnamentAdapter {
  category: OrnamentCategory;
  /** Human-readable anchor description, e.g. "neck and upper chest". */
  anchorDescription: string;
  /** Guide-frame instructions shown before alignment. */
  guidePrompt: string;
  /** Whether this adapter is implemented yet. */
  implemented: boolean;
  computePlacement(
    asset: OrnamentAsset,
    anchors: BodyAnchors,
    frame: FrameSize,
  ): Placement;
}

/** Callbacks the future e-store uses when embedding the try-on module. */
export interface TryOnCallbacks {
  onClose?: () => void;
  onSnapshot?: (imageDataUrl: string) => void;
  onAssetChange?: (assetId: string) => void;
}

export interface TryOnModuleProps {
  /** Product to try on. The e-store passes the selected item. */
  asset: OrnamentAsset;
  /** Optional list the customer can switch between without closing camera. */
  switchableAssets?: OrnamentAsset[];
  callbacks?: TryOnCallbacks;
}
