import { MermaidFlowchart, LayoutResult, MermaidEdge } from '../parser/types';
import { getFigJamShape } from './shapes';
import {
  getNodeColors,
  CONNECTOR_COLOR,
  STROKE_WEIGHT,
  CONNECTOR_STROKE_WEIGHT,
  THICK_STROKE_WEIGHT,
  DOTTED_DASH_PATTERN,
} from './styles';

// Render the parsed flowchart to FigJam
export async function renderToFigJam(
  flowchart: MermaidFlowchart,
  layout: LayoutResult
): Promise<SceneNode[]> {
  const createdNodes: SceneNode[] = [];
  const nodeMap = new Map<string, ShapeWithTextNode>();

  let nodeIndex = 0;

  // Create shapes for each node
  for (const [nodeId, mermaidNode] of flowchart.nodes) {
    const position = layout.nodes.get(nodeId);
    if (!position) continue;

    // Create shape with text
    const shape = figma.createShapeWithText();

    // Set shape type
    const shapeType = getFigJamShape(mermaidNode.shape);
    try {
      shape.shapeType = shapeType as any;
    } catch {
      // Fallback to rounded rectangle if shape type is not supported
      shape.shapeType = 'ROUNDED_RECTANGLE';
    }

    // Position and size the shape
    shape.x = position.x;
    shape.y = position.y;
    shape.resize(position.width, position.height);

    // Apply colors
    const colors = getNodeColors(nodeIndex);
    shape.fills = [{ type: 'SOLID', color: colors.fill }];
    shape.strokes = [{ type: 'SOLID', color: colors.stroke }];
    shape.strokeWeight = STROKE_WEIGHT;

    // Set text content
    try {
      await figma.loadFontAsync(shape.text.fontName as FontName);
      shape.text.characters = mermaidNode.text;
    } catch {
      // Font loading failed, text will use default
      shape.text.characters = mermaidNode.text;
    }

    // Add to canvas
    figma.currentPage.appendChild(shape);
    createdNodes.push(shape);
    nodeMap.set(nodeId, shape);

    nodeIndex++;
  }

  // Create connectors for each edge
  for (const edge of flowchart.edges) {
    const sourceNode = nodeMap.get(edge.source);
    const targetNode = nodeMap.get(edge.target);

    if (!sourceNode || !targetNode) continue;

    const connector = figma.createConnector();

    // Connect to nodes
    connector.connectorStart = {
      endpointNodeId: sourceNode.id,
      magnet: 'AUTO',
    };
    connector.connectorEnd = {
      endpointNodeId: targetNode.id,
      magnet: 'AUTO',
    };

    // Style based on edge type
    connector.strokeWeight =
      edge.style === 'thick' ? THICK_STROKE_WEIGHT : CONNECTOR_STROKE_WEIGHT;

    connector.strokes = [{ type: 'SOLID', color: CONNECTOR_COLOR }];

    // Set dash pattern for dotted lines
    if (edge.style === 'dotted') {
      connector.dashPattern = DOTTED_DASH_PATTERN;
    }

    // Set arrow styles
    connector.connectorEndStrokeCap =
      edge.endArrow === 'arrow' ? 'ARROW_LINES' : 'NONE';

    connector.connectorStartStrokeCap =
      edge.startArrow === 'arrow' ? 'ARROW_LINES' : 'NONE';

    // Add label if present
    if (edge.label) {
      try {
        await figma.loadFontAsync(connector.text.fontName as FontName);
        connector.text.characters = edge.label;
      } catch {
        // Font loading failed, label will be empty
      }
    }

    createdNodes.push(connector);
  }

  return createdNodes;
}
