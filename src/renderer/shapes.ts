import { MermaidNodeShape } from '../parser/types';

// Map Mermaid shapes to FigJam shapeType values
// Reference: https://www.figma.com/plugin-docs/api/properties/ShapeWithTextNode-shapetype/
export const SHAPE_MAP: Record<MermaidNodeShape, string> = {
  rectangle: 'SQUARE',
  rounded: 'ROUNDED_RECTANGLE',
  stadium: 'ROUNDED_RECTANGLE',
  subroutine: 'ROUNDED_RECTANGLE',
  cylinder: 'ENG_DATABASE',
  circle: 'ELLIPSE',
  asymmetric: 'PARALLELOGRAM_RIGHT',
  diamond: 'DIAMOND',
  hexagon: 'HEXAGON',
  parallelogram: 'PARALLELOGRAM_RIGHT',
  parallelogram_alt: 'PARALLELOGRAM_LEFT',
  trapezoid: 'TRAPEZOID',
  trapezoid_alt: 'TRAPEZOID',
};

// Get FigJam shape type from Mermaid shape
export function getFigJamShape(mermaidShape: MermaidNodeShape): string {
  return SHAPE_MAP[mermaidShape] || 'ROUNDED_RECTANGLE';
}
