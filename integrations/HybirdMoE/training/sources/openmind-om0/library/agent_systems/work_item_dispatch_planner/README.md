# Work Item Dispatch Planner

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Planner chọn work item đủ điều kiện từ queue/tracker đã chuẩn hóa.

## Phạm vi và cách dùng

Kiểm tra dispatch state, blocker, label, claim, retry time và concurrency; tie-break ổn định theo priority/time/ID.

## Liên kết và tích hợp

Host supervisor cung cấp queue data, claim và thực thi dispatch.

## Trạng thái và nguyên tắc vận hành

Không poll GitHub/Linear/Jira, tạo workspace, launch agent hay mutate tracker.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
