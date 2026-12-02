# Agent Competencies

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Prompt resources cho competency của non-bot Agents.

## Phạm vi và cách dùng

Mỗi file có ID riêng và skill_id tương ứng; slots được khai báo trong từng prompt.

## Liên kết và tích hợp

Không gộp nhiều prompt hoặc nhúng Skill vào cùng file.

## Trạng thái và nguyên tắc vận hành

Chỉ activate sau review và regression tests.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
