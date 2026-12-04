# Json Content Registry

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Registry JSON local cho record có stable string ID.

## Phạm vi và cách dùng

Load nested JSON theo thứ tự xác định; hỗ trợ buckets, duplicate policy, lookup/list/search và defensive copies.

## Liên kết và tích hợp

Không diễn giải domain fields hoặc fetch remote content.

## Trạng thái và nguyên tắc vận hành

Provenance và duplicate handling phải rõ.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
