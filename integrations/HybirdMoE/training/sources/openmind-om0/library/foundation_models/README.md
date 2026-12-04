# Foundation Models

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

OM-0 là decoder-only byte-level language model do OpenMind tự triển khai. Model khởi tạo ngẫu nhiên và chỉ học khi người vận hành thực hiện một lần huấn luyện thật với corpus được phép sử dụng.

## Native inference

OpenMind nạp checkpoint trực tiếp vào worker Python/PyTorch. Node.js giao tiếp qua stdin/stdout pipes; không có HTTP model server, API key, Ollama, OpenAI-compatible provider hoặc dịch vụ inference bên ngoài.

Thành phần:
- om0_model.py: tokenizer byte-level UTF-8, model và cấu hình.
- om0_training.py: corpus validation, train loop, checkpoint và provenance.
- om0_worker.py: inference worker qua pipe nội bộ.
- openmind_lm.py: CLI train/status/generate.
- om0_server.py: compatibility stub; không tạo server.

## Huấn luyện và chạy

~~~bash
python -m pip install torch
python library/foundation_models/openmind_lm.py train \
  --data ./training-data/om0 \
  --output ./artifacts/openmind-om0.pt \
  --steps 1000

python library/foundation_models/openmind_lm.py status \
  --checkpoint ./artifacts/openmind-om0.pt

npm --prefix library run ai:health
npm --prefix library run ai:chat
~~~

Teacher data có thể được tạo từ OM-0 local và luôn ở trạng thái pending-review cho tới khi con người duyệt. Đây là self-distillation nghiên cứu, không phải nguồn teacher độc lập.

## Trạng thái

- Current product scope is text-only. Image/VLM and audio entrypoints are frozen; the VLM CLI/model loader/training functions and local speech adapters reject execution with `MEDIA_CAPABILITIES_FROZEN`.
- Chưa có checkpoint OM-0 đã huấn luyện được commit.
- Chưa có benchmark đủ căn cứ để gọi model là production-quality.
- Không tương thích trực tiếp với weights/tokenizer Qwen/GPT.
- PyTorch được dùng như thư viện tính toán/autograd; không cung cấp pretrained weights.
- Image/VLM source files and audio adapter source remain reference-only. Their direct model construction, training/inference CLI, speech adapter creation and registration entrypoints are disabled with `MEDIA_CAPABILITIES_FROZEN`.

## Kiểm thử

~~~bash
npm --prefix library test
python -m unittest discover -s library/foundation_models -p 'test_*.py' -v
~~~

Kiểm thử source không chứng minh checkpoint, phần cứng, chất lượng mô hình, adapters hoặc cấu hình offline của máy đích.
