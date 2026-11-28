# Spatial Grid Memory

A local, deterministic memory component adapted from Dungeon's per-map explored-cell persistence and reveal logic.

## API

- `new GridMemory({ maps, initialState, maxRadius })`
- `registerMap(mapId, { width, height, tileSize, columns, rows })`
- `reveal(mapId, { x, y }, radiusCells)`
- `isDiscovered(mapId, cellIndex)`
- `getDiscoveredCells(mapId)`
- `restore(snapshot)`
- `snapshot()`

The component stores only cell indices and map dimensions supplied by the caller. It does not load maps, write save files, render a minimap, infer real-world geography or access a network. Pair it with Versioned State Store when persistence is needed.
