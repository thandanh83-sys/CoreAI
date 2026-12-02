# Playbooks

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Tài liệu mô tả quy trình có thể tái sử dụng, không phải runtime code.

## Phạm vi và cách dùng

Mỗi playbook nêu goal, inputs, dependencies, steps, stop/retry/timeout, approval points, source và output contract.

## Liên kết và tích hợp

Chỉ chạy khi supervisor/HostAgent được phép và capabilities đã được authorize.

## Trạng thái và nguyên tắc vận hành

Playbook không tự có quyền thực thi.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
