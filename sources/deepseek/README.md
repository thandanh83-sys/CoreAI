<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# DeepSeek Source Submodules

<p align="center"><em>Tám repository upstream được pin riêng để nghiên cứu và đối chiếu.</em></p>

Tám repository DeepSeek được lưu dưới dạng Git submodule trong thư mục này. Mỗi gitlink trỏ tới exact upstream commit được ghi trong `SOURCE_IMPORT.json`; nội dung Git tree được lấy khi khởi tạo submodule.

## Clone và khởi tạo

```bash
git clone --recurse-submodules https://github.com/thandanh83-sys/OpenMind.git
cd OpenMind
git submodule status
```

Với checkout đã có:

```bash
git submodule update --init --recursive
```

Không dùng `git submodule update --remote` cho checkout cần tái lập. Khi đổi source pin, cập nhật đồng thời gitlink, `SOURCE_IMPORT.json`, `CATALOG/repositories.json` và source review.

## Danh sách upstream đã pin

| Submodule | Upstream |
|---|---|
| `deepseek-harness` | [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) |
| `DeepSeek-V3` | [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3) |
| `DeepSeek-R1` | [deepseek-ai/DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1) |
| `awesome-deepseek-integration` | [deepseek-ai/awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration) |
| `DeepSeek-Coder` | [deepseek-ai/DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder) |
| `DeepSeek-OCR` | [deepseek-ai/DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR) |
| `DeepSeek-LLM` | [deepseek-ai/DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM) |
| `DeepSeek-VL2` | [deepseek-ai/DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2) |

Inventory file path đầy đủ nằm trong `inventory/INDEX.md`; metadata tree và license nằm trong `SOURCE_IMPORT.json` và [DeepSeek Source Review](../../docs/DEEPSEEK_SOURCE_REVIEW.md).

## Boundary và license

- Đây là nguồn tham khảo; component registry không scan hoặc execute thư mục này.
- Model checkpoint/weight không được bao gồm chỉ vì Git tree có source code.
- License repository không tự áp dụng cho mọi package, dataset, font, hình ảnh hay model artifact mà upstream liên kết.
- DeepSeek Harness tự cảnh báo trạng thái preview và chưa qua security audit; không coi cơ chế sandbox/approval của nó là security boundary hoàn chỉnh.

~~Submodule không phải dependency runtime của OpenMind.~~ Mọi phần chuyển hóa cần review riêng và giữ provenance.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
