// Graph direction types
export type Direction = 'TD' | 'TB' | 'BT' | 'LR' | 'RL';

// Node shapes mapped from Mermaid syntax
export type MermaidNodeShape =
  | 'rectangle'       // A[text]
  | 'rounded'         // A(text)
  | 'stadium'         // A([text])
  | 'subroutine'      // A[[text]]
  | 'cylinder'        // A[(text)]
  | 'circle'          // A((text))
  | 'asymmetric'      // A>text]
  | 'diamond'         // A{text}
  | 'hexagon'         // A{{text}}
  | 'parallelogram'   // A[/text/]
  | 'parallelogram_alt' // A[\text\]
  | 'trapezoid'       // A[/text\]
  | 'trapezoid_alt';  // A[\text/]

// Edge/connection styles
export type EdgeStyle = 'solid' | 'dotted' | 'thick';

// Arrow types
export type ArrowType = 'arrow' | 'none';

// Node definition
export interface MermaidNode {
  id: string;
  text: string;
  shape: MermaidNodeShape;
}

// Edge/connection definition
export interface MermaidEdge {
  source: string;
  target: string;
  style: EdgeStyle;
  startArrow: ArrowType;
  endArrow: ArrowType;
  label?: string;
}

// Parsed flowchart structure
export interface MermaidFlowchart {
  direction: Direction;
  nodes: Map<string, MermaidNode>;
  edges: MermaidEdge[];
}

// Layout position for a node
export interface NodePosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Layout result from dagre
export interface LayoutResult {
  nodes: Map<string, NodePosition>;
  graphWidth: number;
  graphHeight: number;
}
