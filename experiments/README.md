<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Thử nghiệm và benchmark

<p align="center"><em>Mỗi giả thuyết cần một phép thử; mỗi kết quả cần dấu vết có thể truy lại.</em></p>

`experiments/` dành cho những câu hỏi đang được kiểm chứng: thiết kế thử nghiệm, benchmark, baseline/candidate và kết quả có thể tái lập.

## Một hồ sơ thử nghiệm cần ghi

- Câu hỏi nghiên cứu, giả thuyết và phạm vi đo.
- Model/provider version nếu có; dataset, nguồn và license.
- Prompt, cấu hình và commit tương ứng.
- Môi trường, phương pháp, metric và ngưỡng đánh giá.
- Kết quả, giới hạn, sai số và ngày thực hiện.
- Phân biệt test/synthetic data với production data.

## Nguyên tắc

Không commit credential, log riêng tư, dữ liệu cá nhân hoặc dữ liệu chưa rõ quyền sử dụng. Không lấy một kết quả đơn lẻ làm bằng chứng tổng quát.

Benchmark có thể cho thấy candidate tốt hơn baseline trong phạm vi được đo; nó **không chứng minh an toàn**, không cấp quyền truy cập và không thay thế review của con người.

*Thử nghiệm là nơi ý tưởng được quyền thất bại — miễn là thất bại được ghi lại trung thực.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
