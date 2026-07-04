// Cardinality for one side of a relationship
export type Cardinality = 'ZERO_OR_ONE' | 'EXACTLY_ONE' | 'ZERO_OR_MORE' | 'ONE_OR_MORE';

// An attribute within an entity
export interface ERAttribute {
  type: string;
  name: string;
  keys: string[];     // e.g. ["PK"], ["FK"], ["PK","FK"], or []
  comment?: string;
}

// An entity (table)
export interface EREntity {
  name: string;
  attributes: ERAttribute[];
}

// A relationship between two entities
export interface ERRelationship {
  entityA: string;
  cardinalityA: Cardinality;
  entityB: string;
  cardinalityB: Cardinality;
  label: string;
}

// The full parsed ER diagram
export interface MermaidERDiagram {
  entities: Map<string, EREntity>;
  relationships: ERRelationship[];
}
