# Hướng dẫn dựng OpenMind thành trợ lý AI cá nhân

Tài liệu này phân biệt phần đã có trong mã nguồn với phần người vận hành phải chuẩn bị. OpenMind hiện là dự án runtime/model đang phát triển, chưa phải một trợ lý tổng quát đã huấn luyện xong.

## 1. Kiến trúc đang được giữ

- **Một bộ não:** OM-0 là model duy nhất trong runtime chuẩn.
- **Suy luận local:** Node.js gọi worker Python/PyTorch bằng JSON Lines qua stdin/stdout; không cần model API, API key hoặc model HTTP server.
- **Điều phối:** local_assistant_loop nối model với context và adapter bộ nhớ do host cung cấp.
- **Bộ nhớ:** UnifiedMemory lưu fact có scope, provenance và sự kiện sửa/thu hồi. Bộ nhớ truy hồi trong assistant loop hiện là lexical matching, không phải semantic/vector search.
- **Công cụ:** chỉ nên nối các capability hẹp, có schema, giới hạn tài nguyên và quyền do host xác thực. Không chuyển chuỗi lệnh do model sinh ra thẳng vào shell.
- **Giọng nói:** đang FROZEN. Whisper.cpp/Piper và model âm thanh không được đăng ký trong runtime hiện tại.

## 2. Điều kiện máy

Cần chuẩn bị:
- Git.
- Node.js 18 trở lên.
- Python có thể cài và chạy PyTorch tương thích với hệ điều hành/phần cứng.
- Dung lượng lưu trữ cho môi trường Python, corpus và checkpoint.
- CPU có thể chạy thử; GPU tương thích có thể tăng tốc nhưng không được giả định là có.

Không đủ dữ liệu để xác định thời gian huấn luyện, dung lượng checkpoint hoặc tốc độ suy luận trên máy của bạn khi chưa biết CPU, RAM, GPU/VRAM và hệ điều hành.

## 3. Lấy mã nguồn và kiểm tra môi trường

Từ terminal:

~~~bash
git clone https://github.com/thandanh83-sys/OpenMind.git
cd OpenMind
node --version
python --version
~~~

Cài PyTorch theo hướng dẫn chính thức phù hợp với hệ điều hành và thiết bị của bạn. Đây là bước chuẩn bị dependency; sau khi cài xong, runtime inference không cần kết nối dịch vụ AI bên ngoài.

~~~bash
python -m pip install torch
python -m py_compile library/foundation_models/om0_worker.py
npm --prefix library test
python -m unittest discover -s library/foundation_models -p 'test_*.py' -v
~~~

Nếu Python trên máy có tên python3, thay lệnh python bằng python3. Nếu có nhiều môi trường Python, đặt OPENMIND_PYTHON thành đường dẫn tuyệt đối tới interpreter đã cài PyTorch.

## 4. Chuẩn bị dữ liệu huấn luyện hợp pháp

OM-0 hiện khởi tạo ngẫu nhiên; repository không chứa checkpoint trợ lý đã huấn luyện. Corpus mẫu trong training-data/om0/ đang pending review và bị khóa khỏi huấn luyện.

Bạn cần tự chuẩn bị corpus UTF-8 mà bạn sở hữu hoặc có giấy phép cho phép huấn luyện. Trước khi huấn luyện, từng nguồn phải được kiểm tra:
- Chủ sở hữu, license/điều khoản và quyền dùng cho machine learning.
- Nguồn gốc, ngày thu thập, cách lọc và checksum.
- Dữ liệu cá nhân/riêng tư và quyền xử lý.
- Tập train/validation/test tách biệt, không dùng dữ liệu kiểm thử để huấn luyện.

Không tải dữ liệu sách, bài viết, mã nguồn hoặc dữ liệu cá nhân trên mạng về huấn luyện chỉ vì chúng có thể truy cập công khai. Không dùng dữ liệu hội thoại riêng tư của người khác nếu chưa có quyền rõ ràng.

Khi manifest của corpus đã được rà soát và phê duyệt thực sự, chạy lệnh dưới đây với đường dẫn corpus của chính bạn:

~~~bash
python library/foundation_models/openmind_lm.py train \
  --data ./path/to/approved-corpus \
  --manifest ./path/to/approved-corpus/manifest.json \
  --output ./artifacts/openmind-om0.pt \
  --steps 1000
~~~

1000 là số bước được yêu cầu trong ví dụ, không phải cam kết model sẽ đủ thông minh. Không sửa manifest để đánh dấu approved nếu quyền sử dụng và privacy chưa được xác minh.

Kiểm tra checkpoint:

~~~bash
python library/foundation_models/openmind_lm.py status \
  --checkpoint ./artifacts/openmind-om0.pt
~~~

Chỉ tiếp tục khi status xác nhận checkpoint nạp được. Sau đó cần đánh giá trên tập kiểm thử độc lập và ghi lại cấu hình, seed, dataset hash, loss, lỗi thực tế và giới hạn của model.

## 5. Chạy runtime OM-0

Trên macOS/Linux:

~~~bash
export OPENMIND_PYTHON="$(command -v python)"
export OPENMIND_CHECKPOINT_PATH="$PWD/artifacts/openmind-om0.pt"
export OPENMIND_DEVICE=auto
export OPENMIND_MODEL=moc
npm --prefix library run ai:health
npm --prefix library run ai:chat
~~~

Trên Windows PowerShell:

~~~powershell
$env:OPENMIND_PYTHON = (Get-Command python).Source
$env:OPENMIND_CHECKPOINT_PATH = (Resolve-Path .\artifacts\openmind-om0.pt).Path
$env:OPENMIND_DEVICE = "auto"
$env:OPENMIND_MODEL = "moc"
npm --prefix library run ai:health
npm --prefix library run ai:chat
~~~

ai:status chỉ đọc cấu hình; ai:health mới thử nạp checkpoint thật. Nếu checkpoint thiếu hoặc không hợp lệ, runtime phải báo unavailable thay vì chuyển sang API bên ngoài.

## 6. Chạy Personal Assistant với bộ nhớ dài hạn

CLI ai:chat mặc định chỉ giữ lịch sử trong RAM của tiến trình. Để dùng ledger bền vững, repository có lệnh riêng đã nối UnifiedMemory với Local Assistant Loop:

~~~bash
npm --prefix library run ai:assistant
~~~

Mặc định, dữ liệu bộ nhớ được lưu tại thư mục người dùng: ~/.openmind/memory.json. Có thể đổi đường dẫn và scope/actor local bằng biến môi trường:

~~~bash
# macOS/Linux
export OPENMIND_MEMORY_PATH="$HOME/.openmind/memory.json"
export OPENMIND_MEMORY_SCOPE="local-user"
export OPENMIND_MEMORY_ACTOR="local-user"
npm --prefix library run ai:assistant
~~~

~~~powershell
# Windows PowerShell
$env:OPENMIND_MEMORY_PATH = "$HOME\.openmind\memory.json"
$env:OPENMIND_MEMORY_SCOPE = "local-user"
$env:OPENMIND_MEMORY_ACTOR = "local-user"
npm --prefix library run ai:assistant
~~~

Tệp memory là dữ liệu cá nhân, được lưu cục bộ; không commit hoặc chia sẻ nó. Trong ví dụ một người dùng, scope/actor mặc định là local-user. Ứng dụng nhiều người dùng phải lấy chúng từ host principal đã xác thực, không lấy từ nội dung model hoặc request không đáng tin.

Memory không phải trí nhớ hoàn hảo: truy hồi hiện dùng lexical matching, có thể bỏ sót thông tin và có thể trả lại dữ kiện cũ. Cần có quy trình xem, sửa, retract và backup dữ liệu.

## 7. Tìm kiếm thông tin trên Internet

OpenMind có capability tìm kiếm qua SearXNG local. Cài Docker và làm theo [Local Web Search](../deploy/search/README.md), sau đó chạy `npm --prefix library run ai:assistant` và nhập `/search <từ khóa>`. Lệnh `/calc <biểu thức>` dùng bộ tính toán xác định, không thực thi mã. Lệnh `/search <từ khóa>` hiện hiển thị tiêu đề, URL, ngày và trích đoạn từ công cụ tìm kiếm; chưa tự động đưa các trang vào Mộc để tổng hợp vì context window hiện tại của model byte-level còn rất nhỏ. Chỉ gửi truy vấn tìm kiếm rõ ràng; truy vấn sẽ được SearXNG chuyển tới các search engine công khai đã bật. Không gửi mật khẩu, dữ liệu riêng tư hoặc toàn bộ hội thoại vào truy vấn.

## 8. Công cụ và quyền thực thi

Khi bổ sung công cụ, hãy làm theo các nguyên tắc:
1. Mỗi công cụ là một hàm được đăng ký sẵn, có tên và schema cố định.
2. Kiểm tra kiểu dữ liệu, độ dài, đường dẫn và giới hạn tài nguyên trước khi gọi.
3. Đọc dữ liệu có thể cho phép tự động trong sandbox; ghi/xóa/gửi/đăng tải phải yêu cầu approval rõ ràng từ host.
4. Không cho model tạo shell command tùy ý; không dùng exec(command) với nội dung do model cung cấp.
5. Ghi audit event, giới hạn thời gian chạy và có cách hủy tác vụ.

Model chỉ đề xuất kế hoạch. Host giữ quyền quyết định có thực thi hay không.

## 9. Giọng nói

Âm thanh hiện đang FROZEN trong sản phẩm. Chưa cài hoặc đăng ký whisper.cpp/Piper trong runtime chuẩn. Muốn mở lại cần một đợt triển khai riêng:
- Chọn binary và voice model có license phù hợp, xác minh checksum/provenance.
- Chuẩn bị trước toàn bộ binary/model trên máy; runtime không tự tải.
- Xác minh model tiếng Việt thực sự tồn tại và chất lượng phù hợp trước khi cam kết hỗ trợ tiếng Việt.
- Chỉ chạy tiến trình cục bộ với đường dẫn cố định, giới hạn kích thước/tần suất audio và không nhận arbitrary file path từ người dùng.
- Bổ sung test, tài liệu offline và quyết định mở lại trạng thái FROZEN.

Không coi việc có adapter source code hoặc test giả lập là bằng chứng voice đã hoạt động trên máy.

## 10. Nghiệm thu offline

Sau khi cài dependency và checkpoint:
1. Ngắt Internet ở cấp hệ điều hành/mạng.
2. Xóa các biến môi trường liên quan API key hoặc URL model.
3. Chạy ai:health, ai:chat và host assistant.
4. Kiểm tra memory được lưu và khôi phục từ ổ đĩa.
5. Giám sát kết nối mạng của tiến trình; xác nhận không có egress tới dịch vụ AI bên ngoài.
6. Khởi động lại máy và lặp lại bài thử.

Không tuyên bố offline-ready chỉ dựa trên unit test. Không có Internet thì tin tức, thời tiết và dữ liệu website không thể tự cập nhật.

## 11. Những việc người vận hành phải hoàn thành

- [ ] Cài Git, Node.js và Python/PyTorch tương thích.
- [ ] Cung cấp thông số CPU, RAM, GPU/VRAM và hệ điều hành để chọn cấu hình huấn luyện hợp lý.
- [ ] Chuẩn bị corpus có quyền huấn luyện và manifest được rà soát; không dùng corpus mẫu pending-review.
- [ ] Huấn luyện OM-0, kiểm tra checkpoint và đánh giá trên dữ liệu độc lập.
- [ ] Chạy CLI và host assistant trên máy thật.
- [ ] Kiểm tra backup, quyền truy cập và bảo vệ file memory.
- [ ] Thử nghiệm offline có giám sát egress.
- [ ] Chỉ sau đó mới quyết định có mở lại audio hoặc thêm capability mới hay không.

## Trạng thái readiness

| Hạng mục | Trạng thái |
|---|---|
| Native OM-0 architecture + stdio worker | Có mã nguồn; cần checkpoint thật |
| OM-0 trained assistant checkpoint | Chưa có |
| Local CLI | Có; lịch sử chat CLI mặc định ở RAM |
| Persistent memory ledger | Có module; cần host nối vào loop |
| Local Assistant Loop | Có; model adapter đã có, memory do host inject |
| Speech input/output | FROZEN |
| Safe capability execution | Phải qua host authorization/approval; không bật arbitrary shell |
| Offline acceptance on user's machine | Chưa được thực hiện |
