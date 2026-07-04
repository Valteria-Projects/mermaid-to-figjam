import {
  Cardinality,
  ERAttribute,
  EREntity,
  ERRelationship,
  MermaidERDiagram,
} from './erTypes';

// Parse a cardinality marker string into a Cardinality type
function parseCardinality(marker: string): Cardinality {
  switch (marker) {
    case '||':
      return 'EXACTLY_ONE';
    case 'o|':
    case '|o':
      return 'ZERO_OR_ONE';
    case '}|':
    case '|{':
      return 'ONE_OR_MORE';
    case 'o{':
    case '{o':
    case '}o':
    case 'o}':
      return 'ZERO_OR_MORE';
    default:
      return 'EXACTLY_ONE';
  }
}

// Parse an attribute line inside an entity block
// Format: type name [PK|FK|UK] ["comment"]
function parseAttribute(line: string): ERAttribute | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Match: type name [key1[,key2]] ["comment"]
  const match = trimmed.match(
    /^(\w+)\s+(\w+)(?:\s+((?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*))?(?:\s+"([^"]*)")?$/
  );
  if (!match) return null;

  const keys: string[] = [];
  if (match[3]) {
    keys.push(...match[3].split(/\s*,\s*/));
  }

  return {
    type: match[1],
    name: match[2],
    keys,
    comment: match[4],
  };
}

// Parse a relationship line
// Format: EntityA <marker><line><marker> EntityB : "label"
// Markers: || o| |o }| |{ o{ {o }o o}
// Line: -- or ..
const RELATIONSHIP_REGEX =
  /^\s*([A-Za-z_][\w]*)\s+([|o}{]{1,2})(--|\.\.)([|o}{]{1,2})\s+([A-Za-z_][\w]*)\s*:\s*"([^"]*)"\s*$/;

function parseRelationship(line: string): ERRelationship | null {
  const match = line.match(RELATIONSHIP_REGEX);
  if (!match) return null;

  return {
    entityA: match[1],
    cardinalityA: parseCardinality(match[2]),
    entityB: match[5],
    cardinalityB: parseCardinality(match[4]),
    label: match[6],
  };
}

// Ensure an entity exists in the map (creates with empty attributes if missing)
function ensureEntity(
  entities: Map<string, EREntity>,
  name: string
): void {
  if (!entities.has(name)) {
    entities.set(name, { name, attributes: [] });
  }
}

// Main ER diagram parser
export function parseERDiagram(input: string): MermaidERDiagram {
  if (!input.trim()) {
    throw new Error('Empty input: Please provide Mermaid ER diagram code');
  }

  const lines = input.split('\n');

  // Validate header
  const firstLine = lines.find(l => l.trim() && !l.trim().startsWith('%%'));
  if (!firstLine || !/^erDiagram\s*$/i.test(firstLine.trim())) {
    throw new Error('Invalid ER diagram: Must start with "erDiagram"');
  }

  const entities = new Map<string, EREntity>();
  const relationships: ERRelationship[] = [];

  let currentEntity: EREntity | null = null;
  let headerSeen = false;

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines and comments
    if (!trimmed || trimmed.startsWith('%%')) continue;

    // Skip the erDiagram header
    if (!headerSeen && /^erDiagram\s*$/i.test(trimmed)) {
      headerSeen = true;
      continue;
    }

    // Inside an entity block
    if (currentEntity) {
      // Check for block close
      if (trimmed === '}') {
        entities.set(currentEntity.name, currentEntity);
        currentEntity = null;
        continue;
      }

      // Parse attribute
      const attr = parseAttribute(trimmed);
      if (attr) {
        currentEntity.attributes.push(attr);
      }
      continue;
    }

    // Check for entity block opening: EntityName {
    const entityOpen = trimmed.match(/^([A-Za-z_][\w]*)\s*\{\s*$/);
    if (entityOpen) {
      const name = entityOpen[1];
      // If entity already exists (from a relationship line), keep its data
      const existing = entities.get(name);
      currentEntity = existing || { name, attributes: [] };
      continue;
    }

    // Check for inline entity with attributes on same line: EntityName { type attr PK }
    // e.g. DeciduousTree { int ID PK }
    const inlineEntity = trimmed.match(/^([A-Za-z_][\w]*)\s*\{([^}]*)\}\s*$/);
    if (inlineEntity) {
      const name = inlineEntity[1];
      const existing = entities.get(name);
      const entity = existing || { name, attributes: [] };
      const attrStr = inlineEntity[2].trim();
      if (attrStr) {
        const attr = parseAttribute(attrStr);
        if (attr) {
          entity.attributes.push(attr);
        }
      }
      entities.set(name, entity);
      continue;
    }

    // Check for relationship line
    const rel = parseRelationship(trimmed);
    if (rel) {
      ensureEntity(entities, rel.entityA);
      ensureEntity(entities, rel.entityB);
      relationships.push(rel);
      continue;
    }
  }

  // Handle unclosed entity block
  if (currentEntity) {
    entities.set(currentEntity.name, currentEntity);
  }

  if (entities.size === 0) {
    throw new Error('No entities found in ER diagram');
  }

  return { entities, relationships };
}
