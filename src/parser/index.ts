import {
  Direction,
  MermaidFlowchart,
  MermaidNode,
  MermaidEdge,
} from './types';
import {
  DIRECTION_PATTERN,
  matchNode,
  matchEdge,
  extractEdgeLabel,
} from './tokenizer';

export * from './types';
export * from './erTypes';
export { parseERDiagram } from './erParser';

// Detect which type of Mermaid diagram the input contains
export type DiagramType = 'flowchart' | 'erDiagram';

export function detectDiagramType(input: string): DiagramType {
  const firstLine = input.split('\n').find(l => l.trim() && !l.trim().startsWith('%%'));
  if (firstLine && /^erDiagram\s*$/i.test(firstLine.trim())) {
    return 'erDiagram';
  }
  return 'flowchart';
}

// Parse a line that may contain nodes and edges
function parseLine(
  line: string,
  flowchart: MermaidFlowchart
): void {
  // Skip empty lines and comments
  if (!line.trim() || line.trim().startsWith('%%')) {
    return;
  }

  // Check for direction declaration
  const dirMatch = line.match(DIRECTION_PATTERN);
  if (dirMatch) {
    flowchart.direction = dirMatch[1].toUpperCase() as Direction;
    return;
  }

  // Skip subgraph declarations for now (can be extended later)
  if (/^\s*subgraph\s/i.test(line) || /^\s*end\s*$/i.test(line)) {
    return;
  }

  // Split by edge patterns to find node-edge-node sequences
  // We need to handle: A --> B --> C  (chained)
  // And: A --> B  (simple)

  const segments = splitByEdges(line);

  if (segments.length === 0) {
    // Try to parse as a single node definition
    const nodeMatch = matchNode(line.trim());
    if (nodeMatch) {
      if (!flowchart.nodes.has(nodeMatch.id)) {
        flowchart.nodes.set(nodeMatch.id, {
          id: nodeMatch.id,
          text: nodeMatch.text,
          shape: nodeMatch.shape,
        });
      }
    }
    return;
  }

  // Process segments: [node, edge, node, edge, node, ...]
  let prevNodeId: string | null = null;

  for (const segment of segments) {
    if (segment.type === 'node') {
      const nodeStr = segment.value.trim();
      if (!nodeStr) continue;

      // Try to match node with shape
      let nodeMatch = matchNode(nodeStr);

      // If no match, treat as bare node ID
      if (!nodeMatch) {
        const bareId = nodeStr.match(/^([A-Za-z_][\w]*)/);
        if (bareId) {
          nodeMatch = {
            id: bareId[1],
            text: bareId[1],
            shape: 'rectangle',
          };
        }
      }

      if (nodeMatch) {
        // Add or update node
        if (!flowchart.nodes.has(nodeMatch.id)) {
          flowchart.nodes.set(nodeMatch.id, {
            id: nodeMatch.id,
            text: nodeMatch.text,
            shape: nodeMatch.shape,
          });
        } else {
          // Update text/shape if this definition has more info
          const existing = flowchart.nodes.get(nodeMatch.id)!;
          if (nodeMatch.text !== nodeMatch.id && existing.text === existing.id) {
            existing.text = nodeMatch.text;
            existing.shape = nodeMatch.shape;
          }
        }
        prevNodeId = nodeMatch.id;
      }
    } else if (segment.type === 'edge' && prevNodeId) {
      // Store edge info for next node
      segment.sourceId = prevNodeId;
    }
  }

  // Now create edges by connecting nodes
  for (let i = 0; i < segments.length - 2; i++) {
    if (segments[i].type === 'node' && segments[i + 1].type === 'edge' && segments[i + 2].type === 'node') {
      const sourceMatch = matchNode(segments[i].value.trim()) || { id: segments[i].value.trim().match(/^([A-Za-z_][\w]*)/)?.[1] };
      const targetMatch = matchNode(segments[i + 2].value.trim()) || { id: segments[i + 2].value.trim().match(/^([A-Za-z_][\w]*)/)?.[1] };
      const edgeInfo = segments[i + 1];

      if (sourceMatch?.id && targetMatch?.id) {
        const edge: MermaidEdge = {
          source: sourceMatch.id,
          target: targetMatch.id,
          style: edgeInfo.style || 'solid',
          startArrow: edgeInfo.startArrow || 'none',
          endArrow: edgeInfo.endArrow || 'arrow',
          label: edgeInfo.label,
        };
        flowchart.edges.push(edge);
      }
    }
  }
}

interface Segment {
  type: 'node' | 'edge';
  value: string;
  style?: 'solid' | 'dotted' | 'thick';
  startArrow?: 'arrow' | 'none';
  endArrow?: 'arrow' | 'none';
  label?: string;
  sourceId?: string;
}

// Split a line by edge patterns
function splitByEdges(line: string): Segment[] {
  const segments: Segment[] = [];
  let remaining = line.trim();

  // Edge patterns to look for (in order of specificity)
  // Mermaid syntax: A -->|label| B  or  A -- text --> B
  const edgePatterns = [
    // With labels: -->|text| format (most common)
    /(\s*--+>\s*\|[^|]+\|\s*)/,
    /(\s*-\.+-?>\s*\|[^|]+\|\s*)/,
    /(\s*==+>\s*\|[^|]+\|\s*)/,
    // With labels: -- text --> format
    /(\s*--\s+[^-|]+\s+--+>\s*)/,
    // Standard edges (no labels)
    /(\s*<==+>\s*)/,
    /(\s*==+>\s*)/,
    /(\s*==+\s*)/,
    /(\s*<-\.+-?>\s*)/,
    /(\s*-\.+-?>\s*)/,
    /(\s*-\.+-?\s*)/,
    /(\s*<--+>\s*)/,
    /(\s*--+>\s*)/,
    /(\s*--+\s*)/,
  ];

  while (remaining.length > 0) {
    let foundEdge = false;

    for (const pattern of edgePatterns) {
      const match = remaining.match(pattern);
      if (match && match.index !== undefined) {
        // Add node before the edge
        const nodePart = remaining.substring(0, match.index).trim();
        if (nodePart) {
          segments.push({ type: 'node', value: nodePart });
        }

        // Add the edge
        const edgeStr = match[1].trim();
        const edgeMatch = matchEdge(edgeStr);
        const label = extractEdgeLabel(edgeStr);

        segments.push({
          type: 'edge',
          value: edgeStr,
          style: edgeMatch?.style || 'solid',
          startArrow: edgeMatch?.startArrow || 'none',
          endArrow: edgeMatch?.endArrow || 'arrow',
          label,
        });

        remaining = remaining.substring(match.index + match[1].length);
        foundEdge = true;
        break;
      }
    }

    if (!foundEdge) {
      // No more edges, rest is a node
      if (remaining.trim()) {
        segments.push({ type: 'node', value: remaining.trim() });
      }
      break;
    }
  }

  return segments;
}

// Main parser function
export function parseFlowchart(input: string): MermaidFlowchart {
  const flowchart: MermaidFlowchart = {
    direction: 'TD',
    nodes: new Map(),
    edges: [],
  };

  // Validate input
  if (!input.trim()) {
    throw new Error('Empty input: Please provide Mermaid flowchart code');
  }

  const lines = input.split('\n');

  // Check first non-empty, non-comment line for direction
  const firstLine = lines.find(l => l.trim() && !l.trim().startsWith('%%'));
  if (!firstLine || !/^(graph|flowchart)\s+(TD|TB|BT|LR|RL)/i.test(firstLine.trim())) {
    throw new Error('Invalid flowchart: Must start with "graph" or "flowchart" followed by direction (TD, LR, etc.)');
  }

  // Parse each line
  for (const line of lines) {
    parseLine(line, flowchart);
  }

  // Validate we have at least one node
  if (flowchart.nodes.size === 0) {
    throw new Error('No nodes found in flowchart');
  }

  return flowchart;
}
