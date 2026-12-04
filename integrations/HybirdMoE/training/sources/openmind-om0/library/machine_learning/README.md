# Machine Learning

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Các thuật toán ML cổ điển và retrieval helpers bằng JavaScript/ESM.

## Phạm vi và cách dùng

Bao gồm Naive Bayes, KNN, Decision Tree, Probability Averaging Ensemble, K-Means, Collaborative Filtering và Q-Learning; Transformers.js adapter là tùy chọn/disabled.

## Liên kết và tích hợp

Huấn luyện chỉ xảy ra khi caller gọi fit/update/train trên data được phê duyệt; holdout phải tách khỏi tuning.

## Trạng thái và nguyên tắc vận hành

VectorSimilarityIndex nhận embedding, không tạo embedding. Không gọi các module này là LLM.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
