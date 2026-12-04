# Local Assistant Loop

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Local assistant loop nối native OM-0 generation với context và memory adapter do trusted host cung cấp. Hàm createOpenMindLocalAssistant() đã kết nối loop với canonical native runtime; UnifiedMemory có thể được bọc bằng createUnifiedMemoryAdapter().

## Phạm vi và cách dùng

Text flow: validate scope/actor identifiers → lexical memory recall (nếu host cung cấp memory) → native OM-0 generation → persist exchange (nếu host bật memory).

CLI ai:chat hiện dùng GenerativeConversation và giữ history trong RAM của tiến trình. Lệnh ai:assistant đã nối UnifiedMemory vào loop và lưu ledger cục bộ tại ~/.openmind/memory.json (có thể đổi bằng OPENMIND_MEMORY_PATH). Hướng dẫn nằm tại docs/OPENMIND_PERSONAL_ASSISTANT_SETUP.md.

## Giọng nói

Speech input/output đang FROZEN trong canonical runtime. processVoice() là seam thử nghiệm nhận adapter được host inject; các test dùng fake handler để kiểm tra thứ tự STT → generation → TTS. Điều đó không có nghĩa whisper.cpp/Piper đã được cài, đăng ký hoặc hỗ trợ trong sản phẩm. Không bật speech adapter cho đến khi có quyết định mở lại phạm vi, binary/model local đã được kiểm tra license và bài kiểm thử offline.

## Liên kết và tích hợp

scopeId/actorId phải được host lấy từ authenticated principal. Chỉ kiểm tra định dạng ID không chứng minh danh tính. Audio nếu được mở lại phải dùng asset store tenant-scoped; không nhận arbitrary path từ caller.

Loop không thực thi tool, không tự approve plan và không cấp quyền side effect. Mọi hành động phải đi qua host authorization, policy và approval.

## Trạng thái và nguyên tắc vận hành

Memory adapter hiện lexical, không vector/semantic. Không có memory adapter thì loop không lưu trí nhớ bền vững. Không đưa dữ liệu riêng tư vào repository; lưu local memory trong thư mục .openmind/ đã được .gitignore.

## Kiểm tra

Từ repository root:

~~~bash
npm --prefix library test
~~~

Kiểm thử code không chứng minh model weights, speech assets, host identity provider hoặc deployment đã được cấu hình trên máy đích.
