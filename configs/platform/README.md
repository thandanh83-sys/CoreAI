# Platform configuration

Các file ở đây là **cấu hình mục tiêu/tham khảo**, không tự động kích hoạt tính năng.

- `ai-platform.example.ini`: giới hạn thực thi, adapter, storage, provider, discovery và governance.
- Request contract: `../../schemas/platform-request-envelope.schema.json`.
- Resource taxonomy: `../../CATALOG/resource-taxonomy.json`.

Runtime hiện tại chưa có loader cho cấu hình platform này, API Gateway, model provider router, distributed store hoặc discovery scheduler. Không xem giá trị ví dụ là endpoint/model đã cấu hình.

Trước khi triển khai config loader:
1. Validate bằng parser INI chuẩn; từ chối key lạ và giá trị ngoài giới hạn.
2. Không commit secrets; inject qua secret manager/environment.
3. Discovery tắt mặc định, chỉ chạy trên allowlist đã review.
4. Revalidate redirect destinations; chặn loopback, private, link-local và metadata IP.
5. Side-effect bên ngoài phải có policy và approval phù hợp.
