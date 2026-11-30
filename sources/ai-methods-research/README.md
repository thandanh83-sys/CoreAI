# AI Methods Research

<p align="center"><em>External source map — read, compare, adapt, test</em></p>

Thư mục này ghi lại các repository code đã được khảo sát để mở rộng các phương pháp AI trong OpenMind. Đây là **source reference index**, không phải snapshot đầy đủ và không phải dependency runtime.

| Repository | Commit đã khảo sát | License metadata | Nhánh code đã đọc |
|---|---|---|---|
| [scikit-learn/scikit-learn](https://github.com/scikit-learn/scikit-learn) | `fc603cdfb7d5cd601cbd075165626d102c8af226` | BSD-3-Clause | Naive Bayes, KNN, K-Means, Decision Tree |
| [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | `890e398f3fe99e52e855ffc4f2c81fccbe762dd5` | Apache-2.0 | Task pipelines, text/image classification |
| [Farama-Foundation/Gymnasium](https://github.com/Farama-Foundation/Gymnasium) | `ea0634c3451899530ad8f510d05db0d128901a00` | MIT | Environment reset/step contract, terminated/truncated |
| [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | `3e3dbd42c5329dd404669ccd923c005c814bee3a` | MIT | Typed state, reducers, node updates, conditional routing |
| [deepset-ai/haystack](https://github.com/deepset-ai/haystack) | `979c6fdd685fbf452edba594f7c5d5304b9c668b` | Apache-2.0 | Modular RAG pipelines, retrieval/ranking/generation components |

## Quyết định tích hợp

- Classical ML: tự triển khai phiên bản nhỏ, không mang dependency NumPy/SciPy sang JavaScript core.
- RL: thêm tabular Q-learning primitive; chưa có environment runner hoặc benchmark environment.
- Vector retrieval: thêm in-memory vector index; caller phải cung cấp embedding.
- Transformers.js: chỉ thêm adapter host-injected và để disabled khi package/model runtime chưa được cài.
- LangGraph/Haystack: dùng làm tài liệu thiết kế; không import framework vào library vì đã có orchestration/retrieval primitives cần mở rộng có chọn lọc.

## License và provenance

Các license được ghi từ GitHub repository metadata ở thời điểm review. Chúng không thay thế việc kiểm tra license của model weights, datasets, tokenizer assets hoặc model cards. Không có code snapshot của các repository này được đưa vào folder; implementation OpenMind được viết độc lập dựa trên thuật toán/API patterns và đường dẫn nguồn được ghi lại.

Xem [AI Paradigms & Research](../../docs/AI_PARADIGMS_AND_RESEARCH.md) để biết trạng thái tích hợp và khoảng trống.
