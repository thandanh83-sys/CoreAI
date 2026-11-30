const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const finitePositive = value => typeof value === "number" && Number.isFinite(value) && value > 0;

export class GridMemory {
  constructor({ maps = {}, initialState = {}, maxRadius = 8 } = {}) {
    if (!isRecord(maps)) throw new TypeError("maps must be an object");
    if (!Number.isInteger(maxRadius) || maxRadius < 0) throw new RangeError("maxRadius must be a non-negative integer");
    this.maxRadius = maxRadius;
    this.maps = new Map();
    this.discovered = new Map();
    for (const [mapId, dimensions] of Object.entries(maps)) this.registerMap(mapId, dimensions);
    this.restore(initialState);
  }

  registerMap(mapId, dimensions = {}) {
    if (typeof mapId !== "string" || !mapId.trim()) throw new TypeError("mapId must be a non-empty string");
    if (!isRecord(dimensions)) throw new TypeError("map dimensions must be an object");
    const width = dimensions.width;
    const height = dimensions.height;
    const tileSize = dimensions.tileSize ?? dimensions.tile_size ?? 64;
    if (!finitePositive(width) || !finitePositive(height) || !finitePositive(tileSize)) {
      throw new RangeError("map width, height and tileSize must be finite positive numbers");
    }
    const columns = Number.isInteger(dimensions.columns) && dimensions.columns > 0
      ? dimensions.columns : Math.ceil(width / tileSize);
    const rows = Number.isInteger(dimensions.rows) && dimensions.rows > 0
      ? dimensions.rows : Math.ceil(height / tileSize);
    this.maps.set(mapId, { width, height, tileSize, columns, rows });
    const current = this.discovered.get(mapId) ?? new Set();
    this.discovered.set(mapId, new Set([...current].filter(index => index >= 0 && index < columns * rows)));
    return this.getMapShape(mapId);
  }

  getMapShape(mapId) {
    const shape = this.maps.get(mapId);
    return shape ? { ...shape } : null;
  }

  reveal(mapId, position, radiusCells = 1) {
    const shape = this.maps.get(mapId);
    if (!shape) return { changed: false, newlyDiscovered: [], discoveredCells: [] };
    if (!isRecord(position) || !Number.isFinite(position.x) || !Number.isFinite(position.y)) {
      throw new TypeError("position must contain finite x and y coordinates");
    }
    if (!Number.isInteger(radiusCells)) throw new TypeError("radiusCells must be an integer");
    const radius = Math.min(this.maxRadius, Math.max(0, radiusCells));
    const centerColumn = Math.min(shape.columns - 1, Math.max(0, Math.floor(position.x / shape.tileSize)));
    const centerRow = Math.min(shape.rows - 1, Math.max(0, Math.floor(position.y / shape.tileSize)));
    const cells = this.discovered.get(mapId) ?? new Set();
    const newlyDiscovered = [];

    for (let row = Math.max(0, centerRow - radius); row <= Math.min(shape.rows - 1, centerRow + radius); row += 1) {
      for (let column = Math.max(0, centerColumn - radius); column <= Math.min(shape.columns - 1, centerColumn + radius); column += 1) {
        const index = row * shape.columns + column;
        if (!cells.has(index)) {
          cells.add(index);
          newlyDiscovered.push(index);
        }
      }
    }

    this.discovered.set(mapId, cells);
    newlyDiscovered.sort((a, b) => a - b);
    return { changed: newlyDiscovered.length > 0, newlyDiscovered, discoveredCells: this.getDiscoveredCells(mapId) };
  }

  isDiscovered(mapId, cellIndex) {
    const shape = this.maps.get(mapId);
    return Boolean(shape && Number.isInteger(cellIndex) && cellIndex >= 0 && cellIndex < shape.columns * shape.rows
      && this.discovered.get(mapId)?.has(cellIndex));
  }

  getDiscoveredCells(mapId) {
    return [...(this.discovered.get(mapId) ?? [])].sort((a, b) => a - b);
  }

  restore(snapshot = {}) {
    if (!isRecord(snapshot)) return { restored: 0, ignoredMaps: [] };
    let restored = 0;
    const ignoredMaps = [];
    for (const [mapId, values] of Object.entries(snapshot)) {
      const shape = this.maps.get(mapId);
      if (!shape) {
        ignoredMaps.push(mapId);
        continue;
      }
      if (!Array.isArray(values)) continue;
      const valid = new Set();
      for (const value of values) {
        if (Number.isInteger(value) && value >= 0 && value < shape.columns * shape.rows) valid.add(value);
      }
      this.discovered.set(mapId, valid);
      restored += valid.size;
    }
    return { restored, ignoredMaps };
  }

  snapshot() {
    const result = {};
    for (const mapId of [...this.maps.keys()].sort()) {
      const cells = this.getDiscoveredCells(mapId);
      if (cells.length) result[mapId] = cells;
    }
    return result;
  }
}

export const GridMemorySystem = GridMemory;
export default GridMemory;
