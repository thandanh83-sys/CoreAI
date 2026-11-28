# CoreAI Library

Thư viện được phân loại theo **nhiệm vụ mà thành phần AI thực hiện**. Taxonomy này dùng chung cho module từ nhiều dự án và nhiều ngôn ngữ, không phụ thuộc tên repo ban đầu.

## Cây chức năng

    library/
    ├── core_systems/
    ├── agent_systems/
    ├── input_processing/
    ├── output_processing/
    ├── reasoning_and_decision/
    ├── memory_systems/
    ├── knowledge_systems/
    ├── conversation_systems/
    ├── prompt_engineering/
    ├── validation_and_safety/
    ├── data_and_model_adapters/
    ├── tools_and_automation/
    ├── specialized_ai/
    ├── experimental/
    └── unclassified/

## Tra cứu và dùng lại

- Mở CATALOG/index.json để tra từ khóa.
- Mở CATALOG/modules.json để xem tên module, năng lực, ngôn ngữ, trạng thái, phụ thuộc và source_paths.
- Mở CATALOG/categories.json để hiểu ranh giới giữa các nhóm.
- Mã nguồn đang được giữ nguyên dưới sources/; thư mục chức năng hiện là lớp phân loại, không phải bản code đã chuẩn hóa.

## Ý nghĩa nhóm

| Nhóm | Phạm vi |
|---|---|
| core_systems | Hạ tầng dùng chung, cache, cấu hình lõi và facade |
| agent_systems | Agent, registry, coordinator, orchestrator |
| input_processing | Parser, NLP, intent và entity extraction |
| output_processing | Sinh và chuẩn hóa phản hồi |
| reasoning_and_decision | Suy luận, phân tích, lập kế hoạch và quyết định |
| memory_systems | Bộ nhớ hội thoại, lưu trữ và truy xuất |
| knowledge_systems | Tri thức, data hub và retrieval |
| conversation_systems | Dialogue, turn management và persona |
| prompt_engineering | Prompt builder, template, evaluation |
| validation_and_safety | Validator, rule engine và guardrails |
| data_and_model_adapters | Data/model/provider adapters |
| tools_and_automation | Tooling, workflow và automation |
| specialized_ai | Agent/engine chuyên biệt theo lĩnh vực |
| experimental | Thành phần thử nghiệm, cần đánh giá riêng |
| unclassified | Chưa đủ căn cứ để gán vào nhóm AI cụ thể |

## Quy tắc phân loại

Một module có thể có nhiều từ khóa nhưng chỉ có một primary_category. Không gộp module chỉ vì cùng ngôn ngữ hoặc cùng nguồn. Không coi gameplay state machine là AI tổng quát nếu chưa chứng minh được năng lực ra quyết định/autonomy có thể tái sử dụng.
