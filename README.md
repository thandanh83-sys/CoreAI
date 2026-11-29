# OpenMind
### Cùng khám phá và xây dựng AI.

> Không phải mọi dòng mã đều là trí tuệ. Không phải mọi lời hứa đều là năng lực.  
> OpenMind chọn con đường chậm hơn: hiểu rõ từng thành phần, đặt đúng ranh giới, kiểm chứng trước khi trao quyền.

OpenMind là **không gian nghiên cứu, học hỏi và phát triển trí tuệ nhân tạo**. Dự án thu thập ý tưởng, phân loại năng lực, chuyển hóa những phần phù hợp thành component có hợp đồng rõ ràng, rồi kiểm thử trước khi đưa vào registry hoạt động.

OpenMind không tự nhận mình là một nền tảng AI đa tác tử hoàn chỉnh. Đây là nền móng đang được xây dựng: có những viên gạch đã dùng được, có bản vẽ đang chờ thi công, và có những vùng đất vẫn cần khảo sát.

[![CI](https://github.com/thandanh83-sys/OpenMind/actions/workflows/openmind-checks.yml/badge.svg?branch=main)](https://github.com/thandanh83-sys/OpenMind/actions/workflows/openmind-checks.yml)
![Components](https://img.shields.io/badge/components-56-brightgreen)
![Agents](https://img.shields.io/badge/agents-5-blue)

## Bản đồ hành trình

| Thư mục | Vai trò |
|---|---|
| [`library/`](library/README.md) | Những thành phần đã được chuyển hóa thành thư viện runtime |
| [`sources/`](sources/README.md) | Kho tư liệu upstream, snapshot và provenance; không tự động thực thi |
| [`CATALOG/`](CATALOG/index.json) | Bản đồ năng lực, component, agent, nguồn và khoảng trống |
| [`docs/`](docs/OPENMIND_LEARNING_PATH.md) | Kiến trúc, lộ trình học, kiểm định và nhật ký phát triển |
| [`configs/`](configs/README.md) | Các profile cấu hình mẫu và ranh giới vận hành |
| [`schemas/`](schemas/) | Hợp đồng dữ liệu giữa các lớp |
| [`prompts/`](prompts/README.md) | Prompt có phiên bản và hợp đồng đầu vào/đầu ra |
| [`playbooks/`](playbooks/README.md) | Quy trình tác vụ được mô tả và rà soát |
| [`knowledge/`](knowledge/README.md) | Tri thức đã tuyển chọn, có provenance |
| [`experiments/`](experiments/README.md) | Thử nghiệm, benchmark và kết quả có thể tái lập |

## Bắt đầu từ đâu?

Nếu mới bước vào OpenMind, đừng đọc mọi thứ cùng lúc. Hãy đi theo một tuyến có chủ đích:

1. [Tổng quan kiến trúc](docs/OPENMIND_OVERVIEW.md) — hiểu các lớp và ranh giới.
2. [Kiến trúc thư viện](docs/LIBRARY_ARCHITECTURE.md) — hiểu component được tổ chức và đăng ký ra sao.
3. [Thêm component mới](docs/ADDING_COMPONENTS.md) — đi từ ý tưởng đến một thành phần có kiểm thử.
4. [Lộ trình học OpenMind](docs/OPENMIND_LEARNING_PATH.md) — chọn nhánh chuyên sâu phù hợp.
5. [Lộ trình triển khai](docs/OPENMIND_IMPLEMENTATION_ROADMAP.md) — phân biệt thứ tự xây dựng với danh mục mong muốn.

## OpenMind đang có gì?

- **56 component enabled** được phát hiện từ manifest trong `library/`.
- **5 agent manifest** có type `agent`; không đánh đồng mọi bộ điều phối hay rule engine với agent.
- Registry Node.js/ESM quét `library/`; thư mục `sources/` nằm ngoài runtime.
- Có các nền tảng cục bộ cho xử lý đầu vào, tri thức, bộ nhớ, đánh giá, workflow, governance và kiểm định.
- Có các catalog mở rộng để ghi nhận năng lực tương lai và khoảng trống triển khai.

Các con số trên mô tả trạng thái catalog tại thời điểm cập nhật, không phải số dịch vụ đang chạy trên hạ tầng production.

## Bản đồ tương lai không phải công trình đã hoàn thành

OpenMind lưu nhiều danh mục quy mô lớn để nghiên cứu và hoạch định:

- 200 năng lực mở rộng — phân biệt nền tảng một phần với phần chưa triển khai.
- 200 vai trò agent tương lai — các đề xuất được liên kết về nhóm vai trò nền, không phải 200 agent đang hoạt động.
- 200 nền tảng, 200 loại proxy và 200 trường metadata AI — danh mục tham chiếu, không phải tích hợp đang chạy.
- 200 helper Godot/GDScript — bản đồ tái sử dụng và khoảng trống, không phải 200 script đã được triển khai.

Hãy đọc trạng thái trong catalog trước khi xem một mục là tính năng. **Được liệt kê không có nghĩa là đã được xây dựng.**

## Những nguyên tắc không thương lượng

1. **Nguồn khác runtime.** Mã upstream được lưu để nghiên cứu không tự trở thành dependency.
2. **Hợp đồng trước tích hợp.** Component cần manifest, API, giới hạn và kiểm thử phù hợp.
3. **Bằng chứng trước tuyên bố.** Rule, heuristic, TF-IDF hay template không được gọi là suy luận LLM.
4. **Quyền hạn tối thiểu.** Network, shell, external write, credentials và hành động đặc quyền phải do host kiểm soát.
5. **Provenance không bị xóa.** Giữ nguồn, commit, license và quyết định import.
6. **Con người giữ quyền quyết định cuối.** Kết quả đánh giá hay đề xuất không tự cấp quyền triển khai.

## Kiểm tra nhanh

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
python scripts/validate-config-bundle.py
python scripts/validate-benchmarks.py
python scripts/validate-contract-schemas.py
```

GitHub Actions chạy các kiểm tra tương ứng khi có thay đổi. Hãy xem workflow để biết chính xác những gì đang được xác thực.

## Đọc sâu hơn

- [AI Development Log](docs/AI_DEVELOPMENT_LOG.md) — dấu vết thay đổi và quyết định.
- [Repository Audit](docs/OPENMIND_REPOSITORY_AUDIT.md) — kiểm kê cấu trúc và giới hạn.
- [Import Status](docs/IMPORT_STATUS.md) — trạng thái nguồn và quyết định tích hợp.
- [Governance](docs/GOVERNANCE.md) — nguyên tắc kiểm soát.
- [Third-party Notices](docs/THIRD_PARTY_NOTICES.md) — giấy phép và thông báo nguồn ngoài.

---

*OpenMind không được định nghĩa bởi số lượng cái tên trong catalog, mà bởi những gì có thể giải thích, kiểm tra và vận hành một cách có trách nhiệm.*