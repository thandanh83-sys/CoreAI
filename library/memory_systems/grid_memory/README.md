# Grid Memory

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Store cell discovery theo map ID và dimensions do caller cung cấp.

## Phạm vi và cách dùng

Hỗ trợ registerMap, reveal, isDiscovered, getDiscoveredCells, restore và snapshot.

## Liên kết và tích hợp

Không load map, render minimap, persist file hoặc suy luận địa lý thật.

## Trạng thái và nguyên tắc vận hành

Có thể kết hợp VersionedStateStore khi cần persistence.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
