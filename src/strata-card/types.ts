export const CARD_WIDTH = 1000;
export const CARD_HEIGHT = 631;
export const CARD_CORNER_RADIUS = 32;

export type CardSide = 'front' | 'back';
export type RGBTuple = [number, number, number];

export interface CardData {
  // Front face fields
  brandPrefix?: string;
  brandName: string;
  role?: string;
  serial: string;
  name: string;
  handle?: string;
  since?: string;
  avatarUrl?: string;

  // Back face fields (all optional; fixed visual slots)
  timelineStart?: string;
  timelineEnd?: string;
  timelineProgress?: number;
  milestoneLabel?: string;
  milestoneMeta?: string;
  milestoneTitle?: string;
  tagline?: string;
  website?: string;
}

export interface CardInkPalette {
  primaryText: string;
  secondaryText: string;
  mutedText: string;
  accent: string;
  divider: string;
  border: string;
  magstripe: string;
  avatarBg: string;
  avatarText: string;
  brandPrefixBg: string;
  brandPrefixText: string;
  /** Optional override for the serial number color; falls back to secondaryText. */
  serialText?: string;
}

export interface CardMaterial {
  id: string;
  name: string;
  subtitle: string;
  drawBase: (ctx: CanvasRenderingContext2D, w: number, h: number, side: CardSide) => void;
  drawTopo: (ctx: CanvasRenderingContext2D, w: number, h: number, side: CardSide) => void;
  ink: CardInkPalette;
  rim: {
    dark: RGBTuple;
    light: RGBTuple;
  };
  gloss: {
    bandColor: string;
    bandMaxAlpha: number;
    spotColor: string;
    spotAlpha: number;
  };
  shadowColor?: string;
}

export interface ExportPngOptions {
  side?: CardSide;
  filename?: string;
  scale?: number;
}

export interface StrataCardHandle {
  flip: () => void;
  setSide: (side: CardSide) => void;
  exportPng: (options?: ExportPngOptions) => Promise<void>;
}

export interface StrataCardProps {
  data: CardData;
  material: CardMaterial;
  defaultSide?: CardSide;
  interactive?: boolean;
  onSideChange?: (side: CardSide) => void;
  className?: string;
}
