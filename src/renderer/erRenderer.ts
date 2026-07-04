import { MermaidERDiagram, EREntity, Cardinality } from '../parser/erTypes';
import { LayoutResult } from '../parser/types';
import {
  getSortedAttributes,
  calculateColumnWidths,
  ROW_HEIGHT,
  HEADER_HEIGHT,
  CELL_PADDING_X,
} from '../layout/erLayout';
import { getNodeColors, CONNECTOR_COLOR, RGB } from './styles';

// ── Fonts ──────────────────────────────────────────────
const FONT_REGULAR: FontName = { family: 'Inter', style: 'Regular' };
const FONT_BOLD: FontName = { family: 'Inter', style: 'Medium' };
const FONT_SIZE = 12;
const HEADER_FONT_SIZE = 14;

// ── Colors ─────────────────────────────────────────────
const TEXT_COLOR: RGB = { r: 0.13, g: 0.13, b: 0.15 };
const KEY_TEXT_COLOR: RGB = { r: 0.42, g: 0.42, b: 0.48 };
const GRID_COLOR: RGB = { r: 0.8, g: 0.8, b: 0.83 };
const WHITE: RGB = { r: 1, g: 1, b: 1 };

// ── Helpers ────────────────────────────────────────────

function cardinalitySymbol(c: Cardinality): string {
  switch (c) {
    case 'EXACTLY_ONE': return '||';
    case 'ZERO_OR_ONE': return '|o';
    case 'ONE_OR_MORE': return '}|';
    case 'ZERO_OR_MORE': return '}o';
  }
}

function makeRect(
  parent: FrameNode,
  x: number,
  y: number,
  w: number,
  h: number,
  color: RGB,
  opacity = 1,
): RectangleNode {
  const r = figma.createRectangle();
  r.x = x;
  r.y = y;
  r.resize(w, h);
  r.fills = [{ type: 'SOLID', color, opacity }];
  r.strokes = [];
  parent.appendChild(r);
  return r;
}

async function makeText(
  parent: FrameNode,
  x: number,
  y: number,
  content: string,
  font: FontName,
  size: number,
  color: RGB,
): Promise<TextNode> {
  const t = figma.createText();
  t.fontName = font;
  t.fontSize = size;
  t.fills = [{ type: 'SOLID', color }];
  t.characters = content;
  t.x = x;
  t.y = y;
  parent.appendChild(t);
  return t;
}

// ── Build one entity table ─────────────────────────────

async function buildEntityTable(
  entity: EREntity,
  posX: number,
  posY: number,
  colors: { fill: RGB; stroke: RGB },
): Promise<FrameNode> {
  const sorted = getSortedAttributes(entity);
  const cols = calculateColumnWidths(entity);

  // Ensure table is wide enough for the header name
  const minHeaderWidth = Math.ceil(entity.name.length * 8 + 2 * CELL_PADDING_X);
  let tableWidth = cols.typeCol + cols.nameCol + cols.keyCol;
  let nameColActual = cols.nameCol;

  if (minHeaderWidth > tableWidth) {
    nameColActual += (minHeaderWidth - tableWidth);
    tableWidth = minHeaderWidth;
  }

  const tableHeight = HEADER_HEIGHT + sorted.length * ROW_HEIGHT;

  // Create container frame
  const frame = figma.createFrame();
  frame.x = posX;
  frame.y = posY;
  frame.resize(tableWidth, tableHeight);
  frame.fills = [{ type: 'SOLID', color: WHITE }];
  frame.clipsContent = true;

  // ── Header row ───────────────────────────────────────
  // Header background
  makeRect(frame, 0, 0, tableWidth, HEADER_HEIGHT, colors.fill);

  // Header text (centered)
  const headerText = await makeText(
    frame, 0, 0, entity.name, FONT_BOLD, HEADER_FONT_SIZE, TEXT_COLOR,
  );
  headerText.textAutoResize = 'WIDTH_AND_HEIGHT';
  headerText.x = Math.round((tableWidth - headerText.width) / 2);
  headerText.y = Math.round((HEADER_HEIGHT - headerText.height) / 2);

  // Header bottom border
  makeRect(frame, 0, HEADER_HEIGHT - 1, tableWidth, 1, colors.stroke);

  // ── Attribute rows ───────────────────────────────────
  for (let i = 0; i < sorted.length; i++) {
    const attr = sorted[i];
    const rowY = HEADER_HEIGHT + i * ROW_HEIGHT;

    // Alternating row background
    if (i % 2 !== 0) {
      makeRect(frame, 0, rowY, tableWidth, ROW_HEIGHT, colors.fill, 0.25);
    }

    // Horizontal grid line at bottom of each row (except last)
    if (i < sorted.length - 1) {
      makeRect(frame, 0, rowY + ROW_HEIGHT - 1, tableWidth, 1, GRID_COLOR, 0.6);
    }

    // Text Y position (vertically centered in row)
    const textY = rowY + Math.round((ROW_HEIGHT - FONT_SIZE) / 2) - 1;

    // Column 1: type
    await makeText(frame, CELL_PADDING_X, textY, attr.type, FONT_REGULAR, FONT_SIZE, TEXT_COLOR);

    // Column 2: name
    await makeText(
      frame,
      cols.typeCol + CELL_PADDING_X,
      textY,
      attr.name,
      FONT_REGULAR,
      FONT_SIZE,
      TEXT_COLOR,
    );

    // Column 3: keys (PK/FK)
    const keyStr = attr.keys.join(',');
    if (keyStr) {
      await makeText(
        frame,
        cols.typeCol + nameColActual + CELL_PADDING_X,
        textY,
        keyStr,
        FONT_REGULAR,
        FONT_SIZE,
        KEY_TEXT_COLOR,
      );
    }
  }

  // ── Vertical grid lines (column separators) ──────────
  const bodyTop = HEADER_HEIGHT;
  const bodyHeight = sorted.length * ROW_HEIGHT;

  if (bodyHeight > 0) {
    // Line after type column
    makeRect(frame, cols.typeCol, bodyTop, 1, bodyHeight, GRID_COLOR, 0.6);
    // Line after name column
    makeRect(frame, cols.typeCol + nameColActual, bodyTop, 1, bodyHeight, GRID_COLOR, 0.6);
  }

  // ── Table border ─────────────────────────────────────
  frame.strokes = [{ type: 'SOLID', color: colors.stroke }];
  frame.strokeWeight = 1.5;

  figma.currentPage.appendChild(frame);
  return frame;
}

// ── Main renderer ──────────────────────────────────────

export async function renderERToFigJam(
  diagram: MermaidERDiagram,
  layout: LayoutResult,
): Promise<SceneNode[]> {
  // Load fonts upfront
  await figma.loadFontAsync(FONT_REGULAR);
  await figma.loadFontAsync(FONT_BOLD);

  const createdNodes: SceneNode[] = [];
  const entityFrameMap = new Map<string, FrameNode>();

  let entityIndex = 0;

  // ── Render entity tables ─────────────────────────────
  for (const [entityName, entity] of diagram.entities) {
    const position = layout.nodes.get(entityName);
    if (!position) continue;

    const colors = getNodeColors(entityIndex);
    const frame = await buildEntityTable(entity, position.x, position.y, colors);

    createdNodes.push(frame);
    entityFrameMap.set(entityName, frame);
    entityIndex++;
  }

  // ── Render relationship connectors ───────────────────
  for (const rel of diagram.relationships) {
    const sourceNode = entityFrameMap.get(rel.entityA);
    const targetNode = entityFrameMap.get(rel.entityB);
    if (!sourceNode || !targetNode) continue;

    const connector = figma.createConnector();

    connector.connectorStart = {
      endpointNodeId: sourceNode.id,
      magnet: 'AUTO',
    };
    connector.connectorEnd = {
      endpointNodeId: targetNode.id,
      magnet: 'AUTO',
    };

    // Elbowed connectors route cleanly between tables
    try {
      (connector as any).connectorLineType = 'ELBOWED';
    } catch {
      // Fallback to straight
    }

    connector.strokeWeight = 2;
    connector.strokes = [{ type: 'SOLID', color: CONNECTOR_COLOR }];
    connector.connectorEndStrokeCap = 'NONE';
    connector.connectorStartStrokeCap = 'NONE';

    // Connector label: cardinality + relationship
    const cardA = cardinalitySymbol(rel.cardinalityA);
    const cardB = cardinalitySymbol(rel.cardinalityB);
    const label = `${cardA} ${rel.label} ${cardB}`;

    try {
      await figma.loadFontAsync(connector.text.fontName as FontName);
      connector.text.characters = label;
    } catch {
      // Font loading failed
    }

    createdNodes.push(connector);
  }

  return createdNodes;
}
