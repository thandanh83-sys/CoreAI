# Transformers.js Pipeline Adapter

<p align="center"><em>Adapter tùy chọn cho model runtime do host cung cấp</em></p>

Adapter nhận `pipelineFactory` do host inject cùng task và model identifier đã được phê duyệt. Nó khởi tạo pipeline khi có request đầu tiên, dùng lại pipeline trong vòng đời adapter và gọi `dispose()` nếu runtime hỗ trợ.

## Task family được nhận diện

Text classification/generation, summarization, translation, token classification, question answering, image classification/segmentation, object detection, automatic speech recognition, text-to-audio và feature extraction.

## Trạng thái hiện tại

Manifest `enabled: false`. Repository chưa cài `@huggingface/transformers`, chưa pin model/weights và chưa chứng minh inference end-to-end. Host phải quản lý dependency, model approval, download/cache, device/backend và license của từng model.

Adapter không tự tải model hoặc truy cập credential. Test hiện tại dùng pipeline giả lập để xác minh contract, không phải benchmark mô hình thật.
