import { MermaidNodeShape, EdgeStyle, ArrowType } from './types';

// Direction declaration pattern
export const DIRECTION_PATTERN = /^(?:graph|flowchart)\s+(TD|TB|BT|LR|RL)/i;

// Clean up HTML entities and tags in text
function cleanText(text: string): string {
  return text
    // Convert <br>, <br/>, <br /> to newlines
    .replace(/<br\s*\/?>/gi, '\n')
    // Decode common HTML entities
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    // Remove any other HTML tags
    .replace(/<[^>]*>/g, '')
    .trim();
}

// Node shape patterns - order matters (most specific first)
interface NodeMatch {
  id: string;
  text: string;
  shape: MermaidNodeShape;
}

const NODE_PATTERNS: Array<{ pattern: RegExp; shape: MermaidNodeShape }> = [
  // A((text)) - circle
  { pattern: /([A-Za-z_][\w]*)\(\(\s*([^)]*)\s*\)\)/, shape: 'circle' },
  // A([text]) - stadium
  { pattern: /([A-Za-z_][\w]*)\(\[\s*([^\]]*)\s*\]\)/, shape: 'stadium' },
  // A[[text]] - subroutine
  { pattern: /([A-Za-z_][\w]*)\[\[\s*([^\]]*)\s*\]\]/, shape: 'subroutine' },
  // A[(text)] - cylinder
  { pattern: /([A-Za-z_][\w]*)\[\(\s*([^)]*)\s*\)\]/, shape: 'cylinder' },
  // A{{text}} - hexagon
  { pattern: /([A-Za-z_][\w]*)\{\{\s*([^}]*)\s*\}\}/, shape: 'hexagon' },
  // A{text} - diamond
  { pattern: /([A-Za-z_][\w]*)\{\s*([^}]*)\s*\}/, shape: 'diamond' },
  // A>text] - asymmetric
  { pattern: /([A-Za-z_][\w]*)>\s*([^\]]*)\s*\]/, shape: 'asymmetric' },
  // A[/text/] - parallelogram
  { pattern: /([A-Za-z_][\w]*)\[\/\s*([^\/]*)\s*\/\]/, shape: 'parallelogram' },
  // A[\text\] - parallelogram_alt
  { pattern: /([A-Za-z_][\w]*)\[\\\s*([^\\]*)\s*\\\]/, shape: 'parallelogram_alt' },
  // A[/text\] - trapezoid
  { pattern: /([A-Za-z_][\w]*)\[\/\s*([^\\]*)\s*\\\]/, shape: 'trapezoid' },
  // A[\text/] - trapezoid_alt
  { pattern: /([A-Za-z_][\w]*)\[\\\s*([^\/]*)\s*\/\]/, shape: 'trapezoid_alt' },
  // A(text) - rounded
  { pattern: /([A-Za-z_][\w]*)\(\s*([^)]*)\s*\)/, shape: 'rounded' },
  // A[text] - rectangle
  { pattern: /([A-Za-z_][\w]*)\[\s*([^\]]*)\s*\]/, shape: 'rectangle' },
];

// Edge patterns with their styles
interface EdgeMatch {
  style: EdgeStyle;
  startArrow: ArrowType;
  endArrow: ArrowType;
  fullMatch: string;
}

const EDGE_PATTERNS: Array<{ pattern: RegExp; style: EdgeStyle; startArrow: ArrowType; endArrow: ArrowType }> = [
  // Thick arrows
  { pattern: /==+>/, style: 'thick', startArrow: 'none', endArrow: 'arrow' },
  { pattern: /<==+>/, style: 'thick', startArrow: 'arrow', endArrow: 'arrow' },
  { pattern: /==+/, style: 'thick', startArrow: 'none', endArrow: 'none' },
  // Dotted arrows
  { pattern: /-\.+-?>/, style: 'dotted', startArrow: 'none', endArrow: 'arrow' },
  { pattern: /<-\.+-?>/, style: 'dotted', startArrow: 'arrow', endArrow: 'arrow' },
  { pattern: /-\.+-?/, style: 'dotted', startArrow: 'none', endArrow: 'none' },
  // Solid arrows
  { pattern: /<--+>/, style: 'solid', startArrow: 'arrow', endArrow: 'arrow' },
  { pattern: /--+>/, style: 'solid', startArrow: 'none', endArrow: 'arrow' },
  { pattern: /--+/, style: 'solid', startArrow: 'none', endArrow: 'none' },
];

// Try to match a node definition in a string
export function matchNode(str: string): NodeMatch | null {
  for (const { pattern, shape } of NODE_PATTERNS) {
    const match = str.match(pattern);
    if (match) {
      const rawText = match[2].trim() || match[1];
      return {
        id: match[1],
        text: cleanText(rawText),
        shape,
      };
    }
  }

  // Check for bare node ID (no shape specified)
  const bareMatch = str.match(/^([A-Za-z_][\w]*)$/);
  if (bareMatch) {
    return {
      id: bareMatch[1],
      text: bareMatch[1],
      shape: 'rectangle',
    };
  }

  return null;
}

// Try to match an edge pattern in a string
export function matchEdge(str: string): EdgeMatch | null {
  for (const { pattern, style, startArrow, endArrow } of EDGE_PATTERNS) {
    const match = str.match(pattern);
    if (match) {
      return {
        style,
        startArrow,
        endArrow,
        fullMatch: match[0],
      };
    }
  }
  return null;
}

// Extract label from edge syntax
// Supports: A -->|label| B  or  A -- label --> B
export function extractEdgeLabel(edgeStr: string): string | undefined {
  // Check for |label| syntax
  const pipeMatch = edgeStr.match(/\|([^|]+)\|/);
  if (pipeMatch) {
    return cleanText(pipeMatch[1]);
  }

  // Check for -- label -- syntax (between dashes)
  const dashMatch = edgeStr.match(/--\s+([^-]+?)\s+--/);
  if (dashMatch) {
    return cleanText(dashMatch[1]);
  }

  return undefined;
}
