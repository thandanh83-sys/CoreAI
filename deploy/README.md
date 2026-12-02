# Deploy

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Baseline triển khai container self-hosted cho ứng dụng OpenMind và native OM-0 inference. Không còn container/server riêng cho model. Tiến trình API ứng dụng chạy worker Python/PyTorch riêng tư bằng stdin/stdout pipes và nạp checkpoint trên cùng container.

## Cấu hình

- Dockerfile: Node.js 22 + Python virtualenv + PyTorch CPU; cài dependency ở giai đoạn build.
- compose.yaml: generative-api mount checkpoint read-only trực tiếp; PostgreSQL là audit ledger.
- OPENMIND_CHECKPOINT_PATH trỏ đến /models/openmind-om0.pt.
- Không cấu hình OPENMIND_BASE_URL, OPENMIND_API_KEY hoặc OPENMIND_MODEL_SERVER_TOKEN.
- deploy/om0.Dockerfile đã bị xóa; om0_server.py không mở HTTP listener.

## Phạm vi bảo mật

Ứng dụng production vẫn cần host auth adapter, execution extension, audit ledger và approval verifier. Mẫu hiện tại có thể tích hợp OIDC/approval service qua host extension; đây là lớp bảo mật ứng dụng, không phải AI inference provider. Air-gap toàn bộ sản phẩm cần phiên bản auth/approval chạy local và được đánh giá riêng.

## Kiểm tra

Từ repository root:

~~~bash
docker compose --env-file deploy/.env.production -f deploy/compose.yaml config --quiet
npm --prefix library test
~~~

Lệnh test chỉ xác minh source. Cần checkpoint thực, Docker build, host extensions, auth, approval, audit, TLS, backup/restore và bài kiểm tra egress trên máy đích trước khi kết luận production-ready.
