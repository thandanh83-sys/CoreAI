# Vietnamese Literature

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Knowledge package tiếng Việt gồm metadata tác giả/tác phẩm, lý luận, thể loại, trích dẫn, prompt suy ngẫm và từ điển.

## Phạm vi và cách dùng

`index.js` cung cấp local lookup/search/graph queries; `specialists.js` chứa specialist implementations; `data/` là JSON knowledge assets.

## Liên kết và tích hợp

Không cần browser globals hoặc UI. Provider-assisted specialist chỉ hoạt động khi dependency được inject.

## Trạng thái và nguyên tắc vận hành

Heuristic thơ bề mặt không thay phân tích văn học toàn diện.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
