# Hệ sinh thái mã nguồn huấn luyện LLM mở

> Mục tiêu: phân biệt dự án công khai mã huấn luyện với dự án chỉ phát hành trọng số, đồng thời chọn đúng tài liệu tham khảo cho việc phát triển và huấn luyện OM-0.

> **OpenMind policy:** This page is a research bibliography only. None of the external models, checkpoints, hosted inference APIs, datasets or training frameworks listed here is a canonical OpenMind backend. The active training path is OpenMind-native only; external resources require separate license/security review and must never be represented as OpenMind-owned.

## Tóm tắt

Không có một nhãn đơn giản nào đủ để kết luận một hệ thống AI là “mở hoàn toàn”. Cần kiểm tra riêng ít nhất sáu thành phần:

1. **Mã nguồn** kiến trúc, tokenizer, data processing, training, evaluation và inference.
2. **Dữ liệu**: có thể tải được hay không, có công bố nguồn gốc/danh mục hay không, và giấy phép có cho phép mục đích sử dụng dự kiến hay không.
3. **Trọng số và checkpoint**: chỉ checkpoint cuối hay cả checkpoint trung gian/trạng thái optimizer.
4. **Cấu hình và nhật ký**: hyperparameters, training configs, logs, metrics và báo cáo đánh giá.
5. **Khả năng tái lập**: có hướng dẫn, môi trường, scripts và thông tin phần cứng đủ để tái tạo kết quả hay không.
6. **Giấy phép và điều khoản**: license của code không tự động áp dụng cho dataset, model weights hoặc từng nguồn dữ liệu.

Vì vậy, tài liệu này dùng các mức mô tả thực tế thay vì khẳng định một dự án “mở hoàn toàn” chỉ dựa trên việc có repository công khai.

## Dự án nên khảo sát

| Dự án | Thành phần đáng chú ý | Mức minh bạch nên hiểu | Điểm bắt đầu |
|---|---|---|---|
| **AI2 OLMo** | OLMo-core (training), Dolma/Dolmino/Dolma 3 (data), model checkpoints, cấu hình và thông tin training | Một trong các ví dụ nghiên cứu minh bạch nhất; vẫn phải kiểm tra license và điều kiện của từng dataset/model | [OLMo-core](https://github.com/allenai/OLMo-core) · [Dolma](https://github.com/allenai/dolma) · [OLMo trên Hugging Face](https://huggingface.co/allenai) |
| **LLM360** | Amber, CrystalCoder, K2; data preparation, training code, cấu hình, checkpoint trung gian và phân tích | Công bố nhiều thành phần của quá trình pre-training; mức độ đầy đủ khác nhau theo từng model | [GitHub LLM360](https://github.com/LLM360) · [Hugging Face LLM360](https://huggingface.co/LLM360) |
| **Hugging Face ecosystem** | Nanotron (training), FineWeb (data), TRL (post-training/RL), Accelerate (phân tán) | Hệ sinh thái công cụ và dữ liệu, không phải một model hay một quy trình pre-training duy nhất | [Nanotron](https://github.com/huggingface/nanotron) · [FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb) · [TRL](https://github.com/huggingface/trl) · [Accelerate](https://github.com/huggingface/accelerate) |
| **EleutherAI** | GPT-NeoX (training), Pythia (model/checkpoints và nghiên cứu), The Pile (dataset) | Tài nguyên nghiên cứu quan trọng; phải xem riêng tình trạng duy trì, license và khả năng truy cập của từng dataset/model | [GPT-NeoX](https://github.com/EleutherAI/gpt-neox) · [Pythia](https://github.com/EleutherAI/pythia) · [The Pile](https://pile.eleuther.ai/) |
| **Stanford CRFM** | Levanter, framework huấn luyện dựa trên JAX và hỗ trợ môi trường tăng tốc | Framework nghiên cứu; không đồng nghĩa cung cấp một bộ dữ liệu pre-training hoàn chỉnh | [Levanter](https://github.com/stanford-crfm/levanter) |
| **NVIDIA** | Megatron-LM/Core và NeMo Framework cho huấn luyện, fine-tuning, inference quy mô lớn | Framework mã nguồn mở; cần phần cứng, dependency và cấu hình tương thích. Không phải bộ dữ liệu pre-training mặc định | [Megatron-LM](https://github.com/NVIDIA/Megatron-LM) · [NeMo](https://github.com/NVIDIA/NeMo) |
| **Meta Llama** | Model weights, tài liệu model và một số recipe/fine-tuning code | Có code và weights công khai ở nhiều phần, nhưng không công bố đầy đủ corpus và pipeline pre-training gốc của các model Llama | [Llama](https://github.com/meta-llama) · [llama-recipes](https://github.com/meta-llama/llama-recipes) |
| **Alibaba Qwen** | Model weights, inference và một số công cụ/script fine-tuning | Không nên suy ra rằng dữ liệu và toàn bộ pipeline pre-training của mọi thế hệ Qwen đều được công bố | [QwenLM](https://github.com/QwenLM) · [Qwen trên Hugging Face](https://huggingface.co/Qwen) |
| **Mistral AI** | Một số model weights, inference và công cụ fine-tuning | Tình trạng mở và điều khoản khác nhau theo model; không có cơ sở để xem toàn bộ dữ liệu/pipeline pre-training là công khai | [Mistral trên GitHub](https://github.com/mistralai) · [mistral-finetune](https://github.com/mistralai/mistral-finetune) |

### Lưu ý về liên kết OLMo

Repository allenai/OLMo đời đầu hiện được ghi chú là không còn là nơi cập nhật chính cho các bản phát hành mới. Khi nghiên cứu các quy trình hiện hành, ưu tiên [OLMo-core](https://github.com/allenai/OLMo-core). allenai/dolma là toolkit/dataset liên quan đến dữ liệu; không nên gộp license của toolkit với điều khoản của mọi thành phần dữ liệu.

### Phân biệt “open training” và “open weights”

- **Training artifacts được công khai:** có thể kiểm tra mã huấn luyện, cấu hình, dữ liệu hoặc mô tả dữ liệu, checkpoint và kết quả theo mức độ mà dự án phát hành. Đây là nhóm phù hợp để nghiên cứu quy trình pre-training.
- **Open weights:** có thể tải trọng số và chạy/fine-tune theo điều khoản của model. Điều này không tự động cung cấp dữ liệu gốc, data filtering pipeline, toàn bộ training code hay log huấn luyện.
- **Open-source framework:** cung cấp công cụ để người dùng tự xây dựng pipeline. Nó không tự cung cấp dataset hoặc checkpoint.
- **Open dataset:** công bố dữ liệu hoặc công cụ xử lý dữ liệu. Cần kiểm tra license, nguồn gốc, điều kiện phân phối và quyền sử dụng của từng thành phần.

Không nên gom mọi model của Meta, Alibaba, Mistral hoặc bất kỳ nhà phát triển nào vào một nhãn duy nhất: mức công khai và license có thể khác giữa các model và phiên bản.

## Lộ trình tham khảo cho OpenMind

OpenMind đã có mô hình OM-0 byte-level decoder-only, mã training và lệnh smoke-test trong thư mục library/foundation_models/. OM-0 được khởi tạo ngẫu nhiên; repository không chứa một checkpoint pretrained chất lượng cao. Các dự án bên ngoài nên được dùng làm tài liệu tham khảo hoặc công cụ tùy chọn, không được mô tả nhầm là thành phần đã tích hợp.

### 1. Hiểu pipeline pre-training

Ưu tiên đọc theo thứ tự:

1. **OLMo-core** — cấu trúc trainer, cấu hình, checkpoint và quy trình huấn luyện.
2. **Dolma** — cách tổ chức pipeline thu thập/curate dữ liệu và kiểm tra dữ liệu.
3. **LLM360 Amber/CrystalCoder** — cách công bố cấu hình, checkpoint trung gian và phân tích quá trình huấn luyện.
4. **GPT-NeoX hoặc Nanotron** — tham khảo các lựa chọn framework training khác nhau.
5. **Levanter hoặc Megatron-LM** — khảo sát khi cần hiểu JAX hoặc huấn luyện phân tán quy mô lớn.

### 2. Tạo dữ liệu có provenance

Trước khi huấn luyện, cần xác định:
- Nguồn dữ liệu và ngày thu thập.
- License/điều khoản của từng nguồn và quyền sử dụng cho mục đích dự kiến.
- Quy trình loại trùng, lọc chất lượng, lọc dữ liệu nhạy cảm và xử lý dữ liệu cá nhân.
- Quy tắc phân chia train/validation/test để tránh rò rỉ.
- Phiên bản dataset, tokenizer và checksum để có thể tái lập.

Không tải hoặc đưa dữ liệu vào corpus chỉ vì nó có thể truy cập công khai. “Publicly accessible” không đồng nghĩa với “được phép tái phân phối hoặc dùng cho mọi mục đích”.

### 3. Giữ pipeline OM-0 có thể tái lập

Đối với mỗi lần chạy, lưu metadata riêng tư hoặc được kiểm soát truy cập:
- Git commit của mã nguồn.
- Cấu hình model/tokenizer và training.
- Dataset manifest, nguồn, license và checksum.
- Seed, optimizer, scheduler, batch size, sequence length và số bước.
- Phiên bản Python/framework/CUDA/driver và thông tin phần cứng.
- Training loss, validation metrics, checkpoint và trạng thái resume.

Không commit dataset riêng tư, credentials, checkpoint lớn hoặc dữ liệu có bản quyền không được phép vào repository công khai.

### 4. Phân biệt pre-training với post-training

| Giai đoạn | Mục đích | Công cụ tham khảo |
|---|---|---|
| Pre-training | Học phân phối ngôn ngữ từ corpus tokenized | OLMo-core, Nanotron, GPT-NeoX, Levanter, Megatron-LM |
| Supervised fine-tuning | Điều chỉnh theo cặp instruction/response | Hugging Face TRL và các recipe phù hợp |
| Preference optimization | Tối ưu theo dữ liệu preference đã được chuẩn bị hợp lệ | TRL; chọn thuật toán theo mục tiêu và dữ liệu |
| Evaluation | Đo năng lực, regression và nguy cơ data leakage | Bộ benchmark có license rõ ràng, evaluation harness phù hợp |

TRL là công cụ post-training, không thay thế trainer pre-training. Fine-tune một checkpoint có sẵn cũng không tương đương huấn luyện foundation model từ đầu.

## Lệnh hiện có trong OpenMind

Từ repository root, cài môi trường Python và PyTorch theo [Self-Hosted Assistant Setup](SELF_HOSTED_ASSISTANT_SETUP.md), sau đó chạy smoke test nhỏ:

```bash
python library/foundation_models/openmind_lm.py train \
  --data training-data/om0 \
  --output artifacts/openmind-om0.pt \
  --steps 500 --seq-len 128 \
  --d-model 64 --layers 2 --heads 4 --kv-heads 2 \
  --position-embedding rotary --batch-size 1 --device cpu
```

Đây là cấu hình kiểm tra pipeline trên CPU, không phải cấu hình để tạo model cạnh tranh hoặc chứng minh khả năng huấn luyện quy mô lớn. Chất lượng model phụ thuộc vào dữ liệu hợp lệ, tokenizer, kiến trúc, compute, thời lượng huấn luyện và đánh giá.

## Nguyên tắc cập nhật danh mục

Các repository và license có thể thay đổi. Trước khi đưa một dự án vào dependency hoặc pipeline của OpenMind:
1. Kiểm tra repository chính thức, nhánh/tag và trạng thái duy trì.
2. Đọc LICENSE của code, model card và dataset terms riêng biệt.
3. Kiểm tra yêu cầu phần cứng, phiên bản framework và cách lưu checkpoint.
4. Ghi rõ thành phần nào đã được tích hợp, thành phần nào chỉ là tài liệu tham khảo.
5. Không gọi một model là “fully open” nếu không xác minh được dữ liệu, code, weights và điều khoản tương ứng.

## Nguồn tham khảo

- [OLMo-core](https://github.com/allenai/OLMo-core)
- [Dolma](https://github.com/allenai/dolma)
- [LLM360](https://github.com/LLM360)
- [Hugging Face Nanotron](https://github.com/huggingface/nanotron)
- [Hugging Face FineWeb](https://huggingface.co/datasets/HuggingFaceFW/fineweb)
- [Hugging Face TRL](https://github.com/huggingface/trl)
- [EleutherAI GPT-NeoX](https://github.com/EleutherAI/gpt-neox)
- [Stanford CRFM Levanter](https://github.com/stanford-crfm/levanter)
- [NVIDIA Megatron-LM](https://github.com/NVIDIA/Megatron-LM)
