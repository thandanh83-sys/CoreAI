<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Spatial Grid Memory

<p align="center"><em>Ghi nhớ cell đã khám phá theo từng bản đồ, không phụ thuộc renderer.</em></p>

Component xác định được chuyển hóa từ logic reveal/persistence cell theo map của Dungeon.

## API

- `new GridMemory({ maps, initialState, maxRadius })`
- `registerMap(mapId, { width, height, tileSize, columns, rows })`
- `reveal(mapId, { x, y }, radiusCells)`
- `isDiscovered(mapId, cellIndex)`
- `getDiscoveredCells(mapId)`
- `restore(snapshot)`
- `snapshot()`

Component lưu cell index và map dimensions do caller cung cấp. Nó không load map, ghi save file, render minimap, suy luận địa lý thật hoặc truy cập network. Có thể kết hợp VersionedStateStore nếu cần persistence.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
