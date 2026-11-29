# OpenMind — thư viện hiệu ứng giao diện

<p align="center"><img src="../svg-library/brand-mark-light.svg" width="44" alt="OpenMind" /></p>

<p align="center"><em>Hiệu ứng được lưu độc lập, đặt tên theo chuyển động hoặc phản hồi mà chúng tạo ra</em></p>

Thư mục này tập hợp các hiệu ứng đã khảo sát từ hai repository nguồn **Văn Hiến** và **Prompt**, rồi chuyển ngữ sang màu sắc, cấu trúc và nhịp chuyển động của OpenMind. Mỗi hiệu ứng có file riêng; file nguồn được ghi trong [`registry.json`](registry.json).

## Nguồn đã khảo sát

| Repository | Commit được khảo sát | Nhóm hiệu ứng tìm thấy |
|---|---|---|
| [Văn Hiến](https://github.com/thandanh83-sys/van_hien) | `20773fd140206d99466d43082165cb46a99cd0f6` | Dải lụa, splash/sweep, ripple canvas, hạt sương, scroll reveal, card lift/pulse, shimmer, toast, modal, tooltip, spinner, chevron và reduced-motion |
| [Prompt](https://github.com/thandanh83-sys/Prompt) | `b7d73c10b95bd5359ace43fb0f4505da8e114cc5` | Nền radial gradient, glass header, menu fade/scale + blur, gradient CTA glow, card hover lift, accordion expand và child entrance |

Không mang nguyên bộ giao diện, font, màu hồng/tím hoặc logic ứng dụng của các nguồn sang OpenMind. Các file trong đây là **bản thích nghi theo hiệu ứng**, dùng biến và tông xanh của website hiện tại.

## Hiệu ứng đã tích hợp vào HTML

| Hiệu ứng | File tài nguyên | Vị trí sử dụng |
|---|---|---|
| Dải lụa nền xanh chuyển động chậm | [`effect-ambient-silk-ribbons.css`](effect-ambient-silk-ribbons.css) | Nền phía sau nội dung |
| Header kính mờ | [`effect-glass-header.css`](effect-glass-header.css) | Thanh điều hướng cố định |
| Menu mở/đóng fade + scale, overlay blur | [`effect-menu-fade-scale.css`](effect-menu-fade-scale.css) | Menu hai mục hiện có |
| Reveal khi nội dung đi vào viewport | [`effect-scroll-reveal.css`](effect-scroll-reveal.css), [`effect-scroll-reveal.js`](effect-scroll-reveal.js) | Tiêu đề, minh họa, sáu thẻ chức năng |
| Card nâng nhẹ và sáng viền | [`effect-function-card-lift.css`](effect-function-card-lift.css) | Các thẻ ở màn hình Chức năng |
| CTA có quầng sáng xanh khi hover | [`effect-primary-button-glow.css`](effect-primary-button-glow.css) | Nút Khám phá chức năng |
| Sweep lụa khi chuyển màn hình | [`effect-silk-view-transition.css`](effect-silk-view-transition.css), [`effect-view-transition.js`](effect-view-transition.js) | Chuyển giữa Trang chủ và Chức năng |
| Ripple theo thao tác nhấp/chạm | [`effect-water-ripple.css`](effect-water-ripple.css), [`effect-water-ripple.js`](effect-water-ripple.js) | Vùng nội dung chính |

Các hiệu ứng phía trên đã được nối vào `index.html` và `js/main.js`. Chúng không thay router hai màn hình, không thêm dependency ngoài và không chặn thao tác.

## Hiệu ứng đã lưu nhưng chưa bật

| Hiệu ứng | File | Lý do chưa dùng trên trang giới thiệu |
|---|---|---|
| Radial gradient nền độc lập | [`effect-ambient-gradient-backdrop.css`](effect-ambient-gradient-backdrop.css) | OpenMind đã có nền gradient và SVG atmosphere |
| Hạt sương bay | [`effect-floating-dewdrops.css`](effect-floating-dewdrops.css), [`effect-floating-dewdrops.js`](effect-floating-dewdrops.js) | Chuyển động liên tục có thể làm nền AI rối hơn |
| Accordion mở rộng | [`effect-accordion-expand.css`](effect-accordion-expand.css) | HTML hiện không có accordion |
| Pulse nhấn mục tiêu | [`effect-highlight-pulse.css`](effect-highlight-pulse.css) | Chưa có hành động focus/highlight cần gọi |
| Skeleton shimmer | [`effect-skeleton-shimmer.css`](effect-skeleton-shimmer.css) | Trang tĩnh không có trạng thái tải nội dung |
| Toast trượt lên | [`effect-toast-slide.css`](effect-toast-slide.css) | Chưa có thông báo tương tác |
| Modal fade + blur | [`effect-modal-fade-blur.css`](effect-modal-fade-blur.css) | Không thêm modal ngoài luồng hiện tại |
| Tooltip reveal | [`effect-tooltip-reveal.css`](effect-tooltip-reveal.css) | Icon hiện có đã có nhãn trợ năng |
| Chevron xoay | [`effect-chevron-rotate.css`](effect-chevron-rotate.css) | Menu không phải accordion |
| Spinner quay | [`effect-spinner-rotate.css`](effect-spinner-rotate.css) | Chưa có tác vụ chờ |

Các recipe chưa bật vẫn được giữ như tài nguyên tái sử dụng, không bị xóa hoặc nhúng vào HTML một cách không cần thiết.

## Trợ năng và hiệu năng

- Tôn trọng `prefers-reduced-motion`; hiệu ứng chuyển động được tắt khi hệ thống yêu cầu giảm chuyển động.
- Ripple chỉ vẽ khi có thao tác và giới hạn số vòng đang hoạt động; không chạy animation canvas liên tục khi không có tương tác.
- Reveal dùng `IntersectionObserver` và chỉ quan sát màn hình đang hiển thị.
- Các lớp nền có `pointer-events: none`, không che menu hoặc nút.
- Không dùng thư viện animation bên thứ ba.

## Quy ước đặt tên

Dùng mẫu `effect-<chuyển-động-hoặc-phản-hồi>.<css|js>`. Giữ file độc lập, mô tả nguồn trong registry và chỉ liên kết vào HTML sau khi xác nhận tương thích với theme sáng/tối, mobile và reduced-motion.

*Lưu đủ để tái sử dụng; chỉ bật những gì làm giao diện rõ ràng hơn.*
