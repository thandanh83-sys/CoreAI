# AI Paradigms & Research

<p align="center"><em>Bản đồ các loại AI, implementation hiện có và khoảng trống cần nghiên cứu</em></p>

Tài liệu này phân biệt **loại phương pháp**, **code đã tích hợp**, **nguồn đã đọc** và **runtime chưa có**. Một manifest trong catalog không tự chứng minh rằng model đã được huấn luyện, benchmark hay triển khai production.

## 1. Các trường phái và trạng thái

| Trường phái | Ý tưởng | Thành phần OpenMind | Trạng thái |
|---|---|---|---|
| Symbolic / rule-based AI | Luật, điều kiện, predicate, state machine và planner | ConditionEngine, UtilityEngine, ObjectiveEvaluator, DialogueRuleEngine | Đã có, chủ yếu xác định |
| Bayesian learning | Suy luận xác suất từ prior và likelihood | NaiveBayesTextClassifier | Đã tích hợp |
| Instance-based learning | So sánh mẫu mới với dữ liệu đã gắn nhãn | KNearestNeighborsClassifier | Đã tích hợp |
| Tree-based learning | Tách dữ liệu theo feature threshold | DecisionTreeClassifier (CART/Gini) | Đã tích hợp |
| Unsupervised clustering | Tìm nhóm dữ liệu không cần nhãn | KMeansClustering | Đã tích hợp |
| Recommender systems | Dự đoán sở thích từ tương tác/rating | CollaborativeFilteringRecommender | Đã tích hợp |
| Reinforcement learning | Học policy từ reward và feedback môi trường | QLearningAgent | Primitive tabular đã tích hợp |
| Lexical retrieval | Inverted index, TF-IDF và token match | LocalTextSearch | Đã có; không dùng embedding |
| Vector retrieval | Ranking vector bằng similarity metric | VectorSimilarityIndex | Đã có; nhận embedding do caller tạo |
| Knowledge graph | Quan hệ entity tường minh và traversal | KnowledgeGraph, LocalKnowledgeAgent | Đã có |
| Agentic workflow | Node, routing, delegation, dependency và state | HostAgent, AgentPipelineOrchestrator, WorkflowGraphEngine | Đã có; orchestration không đồng nghĩa LLM |
| Transformer / LLM | Attention-based model inference và generation | TransformersJSPipelineAdapter | Adapter source-reviewed, đang tắt |
| Vision / audio multimodal | Image/audio encoder, classification, detection, ASR, TTS | Transformers.js adapter task contracts | Chưa có model runtime hoặc weights được xác minh |
| Deep neural networks | CNN, RNN/LSTM, MLP, GNN và transformer training/inference | Chưa có training runtime | Nghiên cứu tiếp |
| Generative models | Diffusion, GAN, VAE và autoregressive generation | OpenMind OM-0: byte-level decoder Transformer, training/inference scaffold | Có mã huấn luyện từ random init; chưa có corpus/checkpoint được xác minh |
| Fuzzy / evolutionary / probabilistic graphical models | Hệ mờ, tối ưu tiến hóa, Bayesian networks | Một số primitive rời rạc; chưa có framework chuyên biệt | Nghiên cứu tiếp |

## 2. Nguồn code đã khảo sát

### scikit-learn — classical machine learning

- Repository: [scikit-learn/scikit-learn](https://github.com/scikit-learn/scikit-learn)
- Pinned review commit: `fc603cdfb7d5cd601cbd075165626d102c8af226`
- License metadata: BSD-3-Clause.
- File đã đọc: `sklearn/naive_bayes.py`, `sklearn/neighbors/_classification.py`, `sklearn/cluster/_kmeans.py`, `sklearn/tree/_classes.py`.

Điểm kiến trúc học được: mỗi estimator có lifecycle `fit` rồi `predict`; xác suất cần tính trong log-space; KNN có metric/weighting rõ; K-Means cần initialization, convergence và inertia; decision tree cần criterion và điều kiện dừng.

OpenMind viết lại implementation nhỏ bằng JavaScript, không sao chép source estimator của scikit-learn, không kéo NumPy/SciPy vào runtime.

### Hugging Face Transformers.js — transformer pipelines

- Repository: [huggingface/transformers.js](https://github.com/huggingface/transformers.js)
- Pinned review commit: `890e398f3fe99e52e855ffc4f2c81fccbe762dd5`
- License metadata: Apache-2.0.
- File đã đọc: `packages/transformers/src/pipelines.js`, `pipelines/text-classification.js`, `pipelines/image-classification.js`.

Điểm học được: thống nhất giao diện theo task, tách tokenizer/processor với model, trả kết quả có label/score, lazy initialize model pipeline. OpenMind tạo adapter nhận factory do host inject. **Chưa cài thư viện và chưa bật manifest**, nên đây chưa phải inference thật.

### Gymnasium — reinforcement-learning environment contract

- Repository: [Farama-Foundation/Gymnasium](https://github.com/Farama-Foundation/Gymnasium)
- Pinned review commit: `ea0634c3451899530ad8f510d05db0d128901a00`
- License metadata: MIT.
- File đã đọc: `gymnasium/core.py`.

Điểm quan trọng: môi trường tách `reset()` và `step(action)`; kết quả step phân biệt `terminated` và `truncated`. Q-learning của OpenMind là tabular primitive độc lập; caller chịu trách nhiệm cung cấp state/action/reward và định nghĩa terminal semantics.

### LangGraph — stateful agent graph

- Repository: [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph)
- Pinned review commit: `3e3dbd42c5329dd404669ccd923c005c814bee3a`
- License metadata: MIT.
- File đã đọc: `libs/cli/js-examples/src/agent/graph.ts`, `state.ts`.

Điểm học được: state có reducer/default rõ, node trả partial update, cạnh điều kiện quyết định routing và graph được compile trước khi chạy. OpenMind đã có WorkflowGraphEngine cho DAG; bước nghiên cứu tiếp theo là checkpoint/reducer semantics, không tạo một graph engine trùng tên.

### Haystack — modular RAG and pipelines

- Repository: [deepset-ai/haystack](https://github.com/deepset-ai/haystack)
- Pinned review commit: `979c6fdd685fbf452edba594f7c5d5304b9c668b`
- License metadata: Apache-2.0.
- Đã đọc `docs/concepts/pipelines.mdx`, `docs/concepts/pipelines/creating-pipelines.mdx`, `docs/pipeline-components/agents-1/state.mdx` và `agents-1/agent.mdx`.

Điểm học được: pipeline là directed multigraph có thể rẽ nhánh, chạy song song và lặp; component được kết nối qua input/output contract. Tài liệu tạo pipeline minh họa Embedder → Retriever → Prompt Builder → LLM; Agent State dùng schema và handlers để merge giá trị; Agent theo dõi step_count, token usage, tool calls và exit reason. OpenMind hiện mới có lexical/vector retrieval primitives và DAG scheduler; chưa có complete document-to-answer RAG runtime hay Agent run-state reducer.

## 3. Thành phần mới và hợp đồng

- `library/machine_learning/`: 6 thuật toán học máy/decision.
- `library/knowledge_systems/vector_similarity_index/`: vector index nhận embeddings ngoài.
- `library/data_and_model_adapters/transformers_js_pipeline_adapter/`: adapter optional, disabled.
- Mỗi implementation có manifest và unit tests. External inference dependencies không tự động được cài.

## 4. Khoảng trống còn lại

1. **Embedding model:** vector index chưa tạo embedding; cần chọn sentence/image/audio encoder và test chất lượng retrieval.
2. **LLM runtime:** chưa có adapter hoạt động với credential, transport, streaming, timeout, retry và provider conformance test.
3. **Transformer inference:** cần pin package/runtime, backend, model card, model license, memory/compute profile và test thật trước khi bật.
4. **Vision/audio:** task pipeline có adapter contract, nhưng chưa có model weights và dữ liệu kiểm thử được cấp quyền.
5. **Deep learning training:** chưa có tensor/autograd/training loop trong runtime JavaScript này; không được gọi những module ML cổ điển là neural network.
6. **RL experiments:** Q-learning hiện chỉ là tabular update engine; chưa có Gymnasium-compatible environment runner, replay buffer, policy evaluation hay benchmark suite.
7. **Evaluation:** cần train/validation/test split, leakage checks, class metrics, calibration, baseline comparison và dataset provenance trước khi dùng model vào nhiệm vụ thực tế.

## 5. Điều kiện bật runtime ngoài

- License của code, model weights và dataset được kiểm tra riêng; license repo không tự động bao phủ model/dataset.
- Không tự tải code hoặc weights khi import component.
- Model ID, source URL, revision và hash phải được pin.
- Host sở hữu secret, sandbox, filesystem/network, timeout, cost/compute limit và approval.
- Kết quả suy luận phải có model/version, preprocessing, score semantics và evidence metadata.

**Nguyên tắc:** *Một thuật toán đã có unit test chưa đồng nghĩa nó đã được đánh giá trên dữ liệu thực; một adapter đã có test giả chưa đồng nghĩa model đã chạy.*
