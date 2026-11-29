# AI Development Log

## 2026-11-29 — Times New Roman, night theme and interface review

### I. Typography and writing
- Unified the main reading typeface with the `Times New Roman, Times, serif` token, following the body-font approach used in Văn Hiến.
- Kept monospace only for code identifiers and directory-tree samples, where it improves distinction from explanatory prose.
- Reduced the previous negative letter spacing on large headings so Times New Roman retains its natural proportions and Vietnamese diacritics have room.
- Organized this entry with numbered sections and purpose-led headings, following the reference repository's documentation structure without copying its claims or wording.

### II. Light and dark themes
- Added a persistent theme switch to the main application and each standalone page fallback.
- The first visit follows the operating-system color preference; a user selection is saved as `openmind-theme` and reused on later visits.
- Dark mode uses a deep blue-night palette with readable text, translucent panels and a soft light spill from the switch toward the interface frame.
- Added a short lamp-like glow when dark mode is enabled, with reduced-motion support and matching browser theme-color metadata.

### III. Review and correction
- Rechecked the six independent workspaces, all standalone HTML fallbacks, CSS references, local asset paths, canonical URLs and theme controls.
- Kept only one workspace visible at a time; navigation still supports direct hash links, browser history and remembered scroll positions.
- Removed the remaining warm accent from the seal outline so the visual identity remains within the blue family.
- Kept contrast and surface colors explicit in dark mode instead of relying only on automatic inversion.

### IV. Scope and validation
- Changes are limited to presentation HTML, CSS, theme behavior and this development log.
- No OpenMind runtime component, manifest, catalog record, source archive, schema, dependency or workflow definition was modified.
- Static checks and GitHub Actions are used to validate file structure and repository checks; the Pages deployment result is checked separately.


## 2026-11-29 — Independent OpenMind workspaces

- Restructured the root presentation as six independent views: Home, Architecture, Library, Repository, Principles and Status.
- Only the active view is displayed. Scrolling to the bottom of Home does not reveal the Architecture or Library views; navigation switches the workspace in place.
- Added active navigation states, direct hash links, browser back/forward support, saved scroll positions per view and a responsive mobile menu.
- Retained the individual `pages/*.html` files as no-JavaScript and direct-link fallbacks.
- Kept the common Times New Roman typography, pale-blue identity and softened background image. No runtime component, manifest, catalog, source archive or dependency was changed.


## 2026-11-29 — Multi-page presentation and Times New Roman typography

- Reorganized the introduction into separate static pages: home, architecture, library, repository map, principles and project status.
- Added a shared navigation and footer pattern with relative links so visitors move between local pages instead of being sent to individual GitHub documents.
- Kept the GitHub repository as the only outbound destination in the presentation.
- Applied the Times New Roman font stack as the site-wide body and display typeface, following the typography token used by the Văn Hiến reference site.
- Preserved the pale-blue-to-white visual identity, softened background image, desktop/mobile navigation, readable type scale and reduced-motion behavior.
- Reviewed Vietnamese wording, HTML metadata, internal href targets and relative asset paths. No OpenMind runtime components, manifests, catalogs, source archives or dependencies were changed.


## 2026-11-29 — Continuous blue identity and responsive background treatment

- Unified the page palette from the OpenMind mark through the footer around pale blue, soft blue and navy text; removed the isolated warm-red decorative accent.
- Added the existing `assets/anh_nen.jpg` as a dedicated fixed background layer. It is softened with reduced saturation, contrast and opacity so the source artwork remains visible without competing with text.
- Set a page-length blue-to-white gradient: stronger mist blue at the top, progressively lighter through the middle, and near-white at the end.
- Adjusted background scale and visibility separately for desktop, tablet and mobile; reduced card opacity and added blur where needed so the image can be seen gently through the surfaces.
- Kept responsive navigation, accessible text contrast, reduced-motion support and the existing in-page section links.
- Presentation-only update: no runtime components, source archives, manifests, catalog records or dependency versions changed.


## 2026-11-29 — OpenMind presentation redesign

### Visual direction

- Reworked the landing page around a light blue gradient that gradually fades into white, with ink-blue text, restrained teal details and a small seal-red accent.
- Increased heading and body type sizes, strengthened hierarchy and added more deliberate whitespace so the page reads as a complete presentation rather than a short placeholder.
- Added subtle water-and-mountain line work as a Vietnamese visual signature. Kept the ornament restrained instead of layering unrelated effects or decorative trends.
- Used editorial sectioning, a compact system diagram, balanced card grids and a readable repository tree. The layout adapts to mobile and respects reduced-motion preferences.

### Content and navigation

- Kept the reader inside the introduction page for overview, architecture, source map, principles and project status.
- Removed outbound links to individual GitHub documents. Only the GitHub repository actions lead away from the presentation.
- Explained the repository boundary accurately: the registry scans `library/`; `sources/` is a reference archive and is not automatically imported or executed.
- Retained the inventory values of 56 enabled component manifests and 5 agent manifests with an explicit note that enabled does not mean production-ready.
- Included current architecture limits so proposed platform capabilities are not represented as completed features.

### Reference study

- Reviewed the supplied UX/UI explainers and Dribbble gallery for hierarchy, readability, whitespace, responsive composition and restrained component styling.
- Adapted those principles to OpenMind rather than copying a template or adding visual effects without a content purpose.
- Preserved the existing CSS-layer separation and kept page interactions in `js/main.js`.

### Scope

- Changed only the presentation HTML, its CSS/JavaScript layers and this development log.
- Did not change component runtime, manifests, catalogs, source archives, schemas, dependencies or the Pages workflow.
- The root `.nojekyll` file remains in place to keep GitHub Pages from parsing archived Markdown as Liquid.

## 2026-11-29 — Simplified landing page and GitHub Pages fix

- Reduced the landing page to a short presentation: OpenMind introduction, three goals, repository structure and direct links.
- Added an empty root `.nojekyll` file because the failed Pages build was parsing upstream Markdown examples as Liquid templates.
- Failure evidence: run `46246551856`, job `build`; Jekyll stopped at `sources/deepseek/deepseek-harness/docs/defensive-patterns/client-components.md:329` while parsing a JavaScript object example containing `{{ }}`.
- The page remains static HTML/CSS/JavaScript. No runtime component, source archive, catalog or dependency was changed.
- Validation boundary: verify the Pages deployment run triggered by this commit before claiming the site is published.

## 2026-11-29 — OpenMind landing page refactor and asset rename

### Reference review
- Reviewed the public van_hien landing page structure: metadata and preload in the document head; ordered CSS layers for design tokens, base rules, components and layouts.
- Applied the same separation principle to OpenMind without copying the literature application's navigation, content model or service-worker behavior.

### Changes
- Rebuilt the OpenMind introduction page around the existing repository purpose, capability boundaries, architecture, workflow, current status and related projects.
- Moved presentation code out of the HTML into css/variables.css, css/base.css, css/components.css and css/layouts.css; moved interactions into js/main.js.
- Renamed the presentation image to assets/anh_nen.jpg without changing its underlying image bytes.

### Scope
- The component library, manifests, catalogs, source snapshots and dependencies were not modified.

## 2026-11-29 — Thu gọn OpenMind thành bản trình bày

### I. Bố cục
- Chuyển trang chủ thành một mạch trình bày duy nhất, tập trung vào kiến trúc, tổ chức repository và nguyên tắc phát triển.
- Bỏ nhãn tiếng Anh ở đầu trang, breadcrumb, thanh điều hướng nhiều mục và footer lặp.
- Giữ nút chuyển sáng/tối, lưu lựa chọn giao diện và hiệu ứng ánh sáng khi bật chế độ tối.

### II. Nội dung
- Giữ số liệu catalog kèm ghi chú rằng component đang bật có thể bao gồm module thử nghiệm.
- Làm rõ ranh giới giữa `library/` (thư viện hoạt động), `sources/` (mã nguồn tham khảo) và các vùng catalog/tài liệu.
- Rút gọn nguyên tắc thành khảo cứu, chuyển hóa và kiểm chứng; không tuyên bố năng lực vượt quá bằng chứng.

### III. Phạm vi
- Các trang nội dung riêng vẫn được giữ để truy cập trực tiếp, nhưng không còn thanh điều hướng hoặc footer lặp.
- Không thay đổi runtime component, manifest, catalog, schema hay dependency.

## 2026-11-29 — Chuyển trang chủ sang dạng slide

- Chia nội dung thành sáu không gian trình bày riêng: mở đầu, tổng quan, kiến trúc, mã nguồn, phát triển và hiện tại.
- Mỗi phần có chiều cao tối thiểu theo màn hình; thanh đầu trang sticky, có liên kết đến từng phần và tự đổi trạng thái khi cuộn.
- Rút ngắn câu chữ, bỏ các khẩu hiệu và nhãn mang tính trang trí.
- Giữ nút đổi sáng/tối, hiệu ứng ánh sáng và hỗ trợ giảm chuyển động.

