// Modern, clean color palette for professional diagrams
export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface NodeColors {
  fill: RGB;
  stroke: RGB;
}

// Color palette - soft, modern pastels with matching strokes
const COLOR_PALETTE: Array<{ fill: RGB; stroke: RGB }> = [
  // Blue - trust, stability
  {
    fill: { r: 0.91, g: 0.95, b: 1.0 },
    stroke: { r: 0.25, g: 0.47, b: 0.85 },
  },
  // Green - success, growth
  {
    fill: { r: 0.91, g: 0.98, b: 0.93 },
    stroke: { r: 0.18, g: 0.65, b: 0.38 },
  },
  // Purple - creativity, premium
  {
    fill: { r: 0.95, g: 0.93, b: 1.0 },
    stroke: { r: 0.54, g: 0.36, b: 0.85 },
  },
  // Orange - energy, action
  {
    fill: { r: 1.0, g: 0.95, b: 0.9 },
    stroke: { r: 0.93, g: 0.55, b: 0.22 },
  },
  // Cyan - clarity, calm
  {
    fill: { r: 0.9, g: 0.98, b: 0.99 },
    stroke: { r: 0.13, g: 0.59, b: 0.68 },
  },
  // Pink - warmth, approachability
  {
    fill: { r: 1.0, g: 0.93, b: 0.95 },
    stroke: { r: 0.85, g: 0.33, b: 0.5 },
  },
];

// Get consistent colors for a node based on index
export function getNodeColors(index: number): NodeColors {
  return COLOR_PALETTE[index % COLOR_PALETTE.length];
}

// Connector colors
export const CONNECTOR_COLOR: RGB = { r: 0.45, g: 0.45, b: 0.5 };

// Text color
export const TEXT_COLOR: RGB = { r: 0.12, g: 0.12, b: 0.14 };

// Style constants
export const STROKE_WEIGHT = 2;
export const CONNECTOR_STROKE_WEIGHT = 2;
export const THICK_STROKE_WEIGHT = 3;
export const DOTTED_DASH_PATTERN = [8, 6];
