# Machine Learning

<p align="center"><em>Các thuật toán học từ dữ liệu — độc lập với LLM và nhà cung cấp mô hình</em></p>

Thư mục này bổ sung các trường phái học máy cổ điển bằng implementation JavaScript/ESM có test, không yêu cầu API key hoặc model weights.

## Danh mục triển khai

| Mô hình | Nhánh AI | Dạng học | Tác vụ |
|---|---|---|---|
| `naive-bayes-text-classifier` | Bayesian / probabilistic | Supervised | Phân loại văn bản bằng xác suất và Laplace smoothing |
| `knn-classifier` | Instance-based / distance learning | Supervised | Phân loại theo láng giềng gần nhất |
| `decision-tree-classifier` | Tree-based learning | Supervised | Tách đặc trưng số bằng Gini impurity |
| `kmeans-clustering` | Centroid-based clustering | Unsupervised | Gom nhóm vector số và đo inertia |
| `collaborative-filtering-recommender` | Recommender systems | Neighborhood-based | Gợi ý item từ rating của người dùng tương đồng |
| `q-learning-agent` | Reinforcement learning | Model-free, tabular | Cập nhật Q-value bằng temporal difference |
| `vector-similarity-index` | Vector retrieval | Non-parametric retrieval | Xếp hạng embedding do caller cung cấp |
| `transformers-js-pipeline-adapter` | Transformer / multimodal inference | External runtime | Adapter tham chiếu cho text, vision và audio; đang tắt |

## Ví dụ nhanh

```js
import { NaiveBayesTextClassifier } from "./naive_bayes_text_classifier/index.js";

const model = new NaiveBayesTextClassifier({ alpha: 1 });
model.fit(
  ["bầu trời trong xanh", "động cơ xe chạy"],
  ["nature", "vehicle"]
);

console.log(model.classify("bầu trời xanh"));
```

## Phân biệt phạm vi

- **Naive Bayes, KNN, Decision Tree, K-Means, Q-Learning và Collaborative Filtering** là thuật toán học máy/ra quyết định có implementation cục bộ.
- **VectorSimilarityIndex** nhận embedding có sẵn; nó không tạo embedding và không tự biến TF-IDF thành semantic embedding.
- **TransformersJSPipelineAdapter** chỉ gọi factory do host cung cấp. Manifest đang `enabled: false`; chưa có model package, model weights, tokenizer hay inference runtime được cài và xác minh.
- Các module này không phải LLM, không tự học khi ứng dụng đang chạy trừ khi caller gọi `fit`/ `update`/ `train` tương ứng, và không thay thế đánh giá chất lượng trên dataset thực tế.

## Kiểm thử

```bash
npm --prefix library test
npm --prefix library run catalog:build
```

Nguồn thuật toán và quyết định chuyển hóa được ghi tại [AI Paradigms & Research](../../docs/AI_PARADIGMS_AND_RESEARCH.md) và [Research Source Review](../../sources/ai-methods-research/README.md).
