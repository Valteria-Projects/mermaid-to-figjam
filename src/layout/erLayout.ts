import dagre from '@dagrejs/dagre';
import { MermaidERDiagram, EREntity } from '../parser/erTypes';
import { NodePosition, LayoutResult } from '../parser/types';

// Table sizing constants (shared with renderer)
export const ROW_HEIGHT = 32;
export const HEADER_HEIGHT = 38;
export const CELL_PADDING_X = 12;
export const CHAR_WIDTH = 7.8;
export const MIN_TYPE_COL = 75;
export const MIN_NAME_COL = 130;
export const MIN_KEY_COL = 45;

// Sort attributes: PK first, then FK, then regular
export function getSortedAttributes(entity: EREntity): EREntity['attributes'] {
  const pks = entity.attributes.filter(a => a.keys.includes('PK'));
  const fks = entity.attributes.filter(a => a.keys.includes('FK') && !a.keys.includes('PK'));
  const rest = entity.attributes.filter(a => !a.keys.includes('PK') && !a.keys.includes('FK'));
  return [...pks, ...fks, ...rest];
}

// Calculate column widths for an entity
export function calculateColumnWidths(entity: EREntity): {
  typeCol: number;
  nameCol: number;
  keyCol: number;
} {
  let maxType = 0;
  let maxName = 0;
  let maxKey = 0;

  for (const attr of entity.attributes) {
    maxType = Math.max(maxType, attr.type.length);
    maxName = Math.max(maxName, attr.name.length);
    const keyStr = attr.keys.join(',');
    maxKey = Math.max(maxKey, keyStr.length);
  }

  const typeCol = Math.max(MIN_TYPE_COL, Math.ceil(maxType * CHAR_WIDTH + 2 * CELL_PADDING_X));
  const nameCol = Math.max(MIN_NAME_COL, Math.ceil(maxName * CHAR_WIDTH + 2 * CELL_PADDING_X));
  const keyCol = Math.max(MIN_KEY_COL, Math.ceil(maxKey * CHAR_WIDTH + 2 * CELL_PADDING_X));

  return { typeCol, nameCol, keyCol };
}

// Calculate total table dimensions for an entity (shows ALL attributes)
export function calculateTableDimensions(entity: EREntity): { width: number; height: number } {
  const cols = calculateColumnWidths(entity);
  let tableWidth = cols.typeCol + cols.nameCol + cols.keyCol;

  // Ensure table is wide enough for the entity name
  const nameWidth = Math.ceil(entity.name.length * CHAR_WIDTH + 2 * CELL_PADDING_X);
  if (nameWidth > tableWidth) {
    // Expand the name column to fit
    const extra = nameWidth - tableWidth;
    tableWidth = nameWidth;
    // We'll recalculate in renderer using the actual width
  }

  const tableHeight = HEADER_HEIGHT + entity.attributes.length * ROW_HEIGHT;
  return { width: Math.max(tableWidth, 180), height: Math.max(tableHeight, HEADER_HEIGHT + ROW_HEIGHT) };
}

// Layout ER diagram using dagre
export function layoutERDiagram(diagram: MermaidERDiagram): LayoutResult {
  const g = new dagre.graphlib.Graph();

  const entityCount = diagram.entities.size;

  // Find tallest entity to scale spacing
  let maxAttrCount = 0;
  diagram.entities.forEach((entity) => {
    maxAttrCount = Math.max(maxAttrCount, entity.attributes.length);
  });

  // Scale spacing based on diagram complexity
  const complexityFactor = Math.min(3, 1 + (entityCount / 15) + (maxAttrCount / 25));
  const nodesep = Math.round(90 * complexityFactor);
  const ranksep = Math.round(110 * complexityFactor);

  g.setGraph({
    rankdir: 'TB',
    nodesep,
    ranksep,
    marginx: 60,
    marginy: 60,
    ranker: 'network-simplex',
  });

  g.setDefaultEdgeLabel(() => ({}));

  // Add entity nodes sized to fit ALL attributes
  diagram.entities.forEach((entity, name) => {
    const { width, height } = calculateTableDimensions(entity);
    g.setNode(name, { width, height, label: name });
  });

  // Add relationship edges
  diagram.relationships.forEach((rel) => {
    g.setEdge(rel.entityA, rel.entityB);
  });

  dagre.layout(g);

  const nodePositions = new Map<string, NodePosition>();

  g.nodes().forEach((nodeId) => {
    const node = g.node(nodeId);
    if (node) {
      nodePositions.set(nodeId, {
        x: node.x - node.width / 2,
        y: node.y - node.height / 2,
        width: node.width,
        height: node.height,
      });
    }
  });

  const graphInfo = g.graph();

  return {
    nodes: nodePositions,
    graphWidth: graphInfo.width || 800,
    graphHeight: graphInfo.height || 600,
  };
}
