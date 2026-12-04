# Docs

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Mục lục tài liệu kiến trúc, HLD, triển khai, governance, kiểm toán, lộ trình và nghiên cứu của OpenMind.

## Kiểm toán và điều hướng repository

| Tài liệu | Nội dung |
|---|---|
| [OpenMind Resource Migration Plan](OPENMIND_RESOURCE_MIGRATION_PLAN.md) | Lộ trình phân loại, tích hợp và tái cấu trúc tài nguyên |
| [Live Resource Inventory](../CATALOG/openmind-live-resource-inventory.json) | Snapshot SHA và phân loại toàn bộ tài nguyên tracked |

| Tài liệu | Nội dung |
|---|---|
| [OpenMind Native Rebuild Policy](OPENMIND_NATIVE_REBUILD_POLICY.md) | Quy tắc tự chủ, quyền sở hữu, phân loại tài nguyên và lộ trình tái cấu trúc |
| [OpenMind Native Training](OPENMIND_TRAINING_INTEGRATION.md) | Pipeline huấn luyện chỉ dùng mã nguồn và corpus hợp lệ của OpenMind |\n\n| Tài liệu | Nội dung |\n|---|---|\n| [Current repository structure audit](CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md) | Số liệu live-tree hiện tại, ranh giới tích hợp và giới hạn của đợt kiểm tra |\n| [Repository structure](../REPOSITORY_STRUCTURE.md) | Quyền sở hữu thư mục và quy tắc tổ chức |\n| [Repository file inventory](OPENMIND_FILE_INVENTORY.md) | Trạng thái catalog và cảnh báo snapshot cũ |\n\n## Tài liệu chính

| Tài liệu | Nội dung |
|---|---|
| [Generative AI Architecture](OPENMIND_GENERATIVE_AI_ARCHITECTURE.md) | Kiến trúc runtime tạo sinh |
| [Unified Runtime HLD](OPENMIND_UNIFIED_RUNTIME_HLD.md) | Request flow, policy, audit và execution |
| [Self-Hosted Assistant Setup](SELF_HOSTED_ASSISTANT_SETUP.md) | Cài đặt OM-0, speech local và memory |
| [Open LLM Training Ecosystem](OPEN_TRAINING_ECOSYSTEM.md) | Nguồn training code/dữ liệu/checkpoint, phân biệt open training và open weights |
| [Training Asset Acquisition](../training-assets/README.md) | Cách tải model snapshots, source repositories và datasets tùy chọn |
| [Pinned Training Sources](../sources/ai-ecosystem/training/README.md) | 12 upstream training/data repositories được pin bằng Git submodule |
| [OpenMind Training Integration](OPENMIND_TRAINING_INTEGRATION.md) | Luồng data → pre-training → post-training → inference adapter → toàn hệ thống |
| [Repository Structure](../REPOSITORY_STRUCTURE.md) | Cấu trúc và quyền sở hữu thư mục |
| [Deployment](../deploy/README.md) | Docker Compose, API và host extensions |

## Phạm vi và cách dùng

Ưu tiên tài liệu kiến trúc Generative AI, Unified Runtime HLD, repository map, deployment và self-host guide làm nguồn điều hướng. Tài liệu hệ sinh thái training là danh mục nghiên cứu; các framework bên ngoài chưa được coi là dependency hoặc tích hợp mặc định của OpenMind. Quy trình acquisition lưu file nhị phân ngoài Git và không tự động tải dataset.

## Trạng thái và nguyên tắc vận hành

Đọc trạng thái triển khai theo code/tests hiện tại; roadmap hoặc design document không tự chứng minh implementation. Với dữ liệu, model và framework bên ngoài, xác minh license/provenance riêng cho code, dataset và weights.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
python -m py_compile tools/fetch_open_training_assets.py
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
