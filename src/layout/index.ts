import dagre from '@dagrejs/dagre';
import {
  MermaidFlowchart,
  MermaidNodeShape,
  NodePosition,
  LayoutResult,
  Direction,
} from '../parser/types';

// Default dimensions for different shapes
// Note: Diamond/hexagon shapes need extra space since text area is smaller than bounds
const SHAPE_DIMENSIONS: Record<MermaidNodeShape, { width: number; height: number; widthMultiplier?: number; heightMultiplier?: number }> = {
  rectangle: { width: 180, height: 60 },
  rounded: { width: 180, height: 60 },
  stadium: { width: 200, height: 60 },
  subroutine: { width: 180, height: 60 },
  cylinder: { width: 140, height: 80 },
  circle: { width: 100, height: 100, widthMultiplier: 1.4, heightMultiplier: 1.4 },
  asymmetric: { width: 180, height: 60 },
  diamond: { width: 160, height: 100, widthMultiplier: 1.6, heightMultiplier: 1.6 },
  hexagon: { width: 160, height: 70, widthMultiplier: 1.3, heightMultiplier: 1.2 },
  parallelogram: { width: 200, height: 60, widthMultiplier: 1.3 },
  parallelogram_alt: { width: 200, height: 60, widthMultiplier: 1.3 },
  trapezoid: { width: 200, height: 60, widthMultiplier: 1.2 },
  trapezoid_alt: { width: 200, height: 60, widthMultiplier: 1.2 },
};

// Calculate dimensions based on text content (handles multiline)
function calculateDimensions(
  text: string,
  shape: MermaidNodeShape
): { width: number; height: number } {
  const config = SHAPE_DIMENSIONS[shape] || SHAPE_DIMENSIONS.rectangle;
  const charWidth = 10; // Approximate character width in pixels
  const lineHeight = 24; // Line height in pixels
  const paddingX = 50; // Horizontal padding
  const paddingY = 30; // Vertical padding

  // Split by newlines to handle multiline text
  const lines = text.split('\n');
  const maxLineLength = Math.max(...lines.map(line => line.length));
  const numLines = lines.length;

  // Calculate base dimensions from text
  let textWidth = maxLineLength * charWidth + paddingX;
  let textHeight = numLines * lineHeight + paddingY;

  // Apply multipliers for shapes where text area is smaller than bounds
  const widthMult = config.widthMultiplier || 1;
  const heightMult = config.heightMultiplier || 1;

  const width = Math.max(config.width, textWidth * widthMult);
  const height = Math.max(config.height, textHeight * heightMult);

  return { width, height };
}

// Map direction to dagre rankdir
function mapDirection(direction: Direction): string {
  switch (direction) {
    case 'TD':
    case 'TB':
      return 'TB';
    case 'BT':
      return 'BT';
    case 'LR':
      return 'LR';
    case 'RL':
      return 'RL';
    default:
      return 'TB';
  }
}

// Calculate layout positions using dagre
export function layoutGraph(flowchart: MermaidFlowchart): LayoutResult {
  // Create a new directed graph
  const g = new dagre.graphlib.Graph();

  // Set graph properties
  g.setGraph({
    rankdir: mapDirection(flowchart.direction),
    nodesep: 60, // Horizontal separation between nodes in the same rank
    ranksep: 80, // Vertical separation between ranks
    marginx: 40,
    marginy: 40,
    ranker: 'network-simplex',
  });

  // Default edge label
  g.setDefaultEdgeLabel(() => ({}));

  // Add nodes to the graph
  flowchart.nodes.forEach((node, id) => {
    const { width, height } = calculateDimensions(node.text, node.shape);

    g.setNode(id, {
      width,
      height,
      label: node.text,
    });
  });

  // Add edges to the graph
  flowchart.edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  // Run the layout algorithm
  dagre.layout(g);

  // Extract node positions (dagre uses center coordinates, we need top-left)
  const nodePositions = new Map<string, NodePosition>();

  g.nodes().forEach((nodeId) => {
    const dagreNode = g.node(nodeId);
    if (dagreNode) {
      nodePositions.set(nodeId, {
        x: dagreNode.x - dagreNode.width / 2,
        y: dagreNode.y - dagreNode.height / 2,
        width: dagreNode.width,
        height: dagreNode.height,
      });
    }
  });

  // Get graph dimensions
  const graphInfo = g.graph();

  return {
    nodes: nodePositions,
    graphWidth: graphInfo.width || 800,
    graphHeight: graphInfo.height || 600,
  };
}
