Dưới đây là bản **`frontend_ui_guidelines.md`** đã hợp nhất toàn bộ quy chuẩn gốc của nhóm với các kinh nghiệm thực chiến từ cụm `T-01`–`T-03` (tách hook dưới 200 dòng, chống nháy khi đổi filter, validate `onBlur`, chuẩn hóa `ids.js` và sửa lỗi gọi `api.*`), bạn chỉ cần copy đè thẳng vào file trong repo là cả nhóm và AI agent dùng chung được ngay:

```markdown
# Hướng dẫn chuẩn phát triển UI Frontend (`frontend_ui_guidelines.md`)

Tài liệu này quy định kiến trúc thư mục, phân chia trách nhiệm, quy ước gọi API và quy chuẩn giao diện để các thành viên / AI agent triển khai đồng bộ các màn hình trong phân hệ `PARENT`, `TEACHER`, `ADMIN`.

---

## 1. Quy tắc vàng về Khung Layout (`Layout` vs `Page`)

1. **Chỉ tập trung vào nội dung bên trong `<main>`:**
   - Toàn bộ ứng dụng sau đăng nhập đã được bọc bởi `ParentLayout`, `TeacherLayout`, hoặc `AdminLayout`.
   - Các layout này đã chứa sẵn `SidebarMenu`, `AppHeader`, `AppFooter` và render trang con thông qua `<Outlet context={...} />`.
   - **Tuyệt đối không** tự tạo lại `<aside>`, `<header>`, `<footer>` hay thanh menu chuyển hướng bên trong các file màn hình (`src/pages/...`).
2. **Không tự ý sửa component/layout dùng chung:**
   - Các file trong `src/components/` (`SidebarMenu.jsx`, `AppHeader.jsx`, `AppFooter.jsx`, `UnsavedChangesModal.jsx`), `src/components/status/` và `src/layouts/` là thành phần dùng chung toàn dự án.
   - Nếu cần thay đổi cấu trúc hoặc giao diện của nhóm file này, **bắt buộc phải thống nhất với cả nhóm trước khi sửa**.

---

## 2. Kiến trúc Module & Giới hạn kích thước file (`< 200` dòng)

Mỗi màn hình đặt trong `src/pages/{role}/` (`parent`, `teacher`, `admin`) và tuân thủ nguyên tắc **tách biệt Logic và Giao diện**:

| Thành phần | Đường dẫn mẫu | Vai trò & Quy tắc |
| :--- | :--- | :--- |
| **Container (Điều phối)** | `{TenManHinh}Page.jsx` | - Nhận ngữ cảnh chung từ layout qua `useOutletContext()` và đồng bộ URL.<br>- Kết nối các hook dữ liệu/hành động và truyền props xuống `*View.jsx`.<br>- Không chứa mã JSX dàn trang phức tạp. |
| **Presentational (UI thuần)** | `{TenManHinh}View.jsx` | - Nhận toàn bộ dữ liệu và callback qua `props`.<br>- Không gọi API trực tiếp.<br>- Xử lý hiển thị trạng thái loading, empty, error qua `src/components/status`. |
| **Hooks & Helpers (khi màn hình phức tạp)** | `src/pages/{role}/{feature}/`<br>`use{Feature}Data.js`<br>`use{Feature}Actions.js`<br>`{feature}Helpers.js` | - Khi `Page.jsx` vượt quá **~200 dòng**, tách riêng hook tải dữ liệu (`Data`), hook xử lý form/mutation (`Actions`) và hàm thuần túy (`Helpers`).<br>- **Không** tạo hook wrapper trung gian chỉ để bọc lại 1–2 hook con rồi gọi 1 dòng trong `Page.jsx`. |

> **Phong cách code:** Dự án dùng React 19 + Vite + JavaScript thuần (không TypeScript) và **không viết JSDoc** trong các file frontend.

---

## 3. Quy chuẩn Gọi API (`src/services/*.js`) & Xử lý ID

1. **Quy tắc gọi `api` client (`api.get`, `api.post`, `api.put`, `api.patch`, `api.delete`):**
   - Đường dẫn **không** có tiền tố `/api` (ví dụ: `'/admin/users'`, `'/classes'`, `'/grades'`).
   - Với các request ghi (`POST`, `PUT`, `PATCH`), truyền **trực tiếp object payload** ở tham số thứ 2 và `{ signal }` ở tham số thứ 3. **Tuyệt đối không bọc thừa `{ body: payload }`**:
     ```js
     // ĐÚNG
     const data = await api.put('/grades', payload, { signal });

     // SAI (Backend sẽ nhận toàn bộ trường là null -> lỗi 400)
     const data = await api.put('/grades', { body: payload, signal });
     ```
2. **Chuẩn hóa ID số nguyên dương (`src/utils/ids.js`):**
   - Dùng duy nhất `src/utils/ids.js` để kiểm tra và chuẩn hóa ID (chặn số `0` ở đầu, giới hạn khoảng số an toàn). **Không tự viết lại hàm parse ID ở file khác.**
   - `parseId(raw)` trả về `{ value, isEmpty, isValid }` — dùng cho ô input lọc tùy chọn (cho phép rỗng).
   - `getValidId(raw)` trả về chuỗi ID hợp lệ hoặc `''` — dùng để đọc `searchParams` / `outletContext`.

---

## 4. Chia sẻ ngữ cảnh, Chống Race Condition & Chống Nháy Màn Hình

### 4.1. Đồng bộ `useOutletContext` & URL Query (`useSearchParams`)
- Đọc ngữ cảnh chung từ Layout qua `useOutletContext()` và đồng bộ lên query string (`?classId=...&subjectId=...` hoặc `?studentId=...`) để giữ nguyên trạng thái khi chuyển tab hoặc tải lại trang (`F5`).
- Luôn dùng `AbortController` trong `useEffect` khi gọi API `GET` để hủy request cũ nếu người dùng đổi bộ lọc liên tục.

### 4.2. Chống nháy màn hình khi đổi bộ lọc / phân trang (Anti-Flicker)
Không bật màn hình skeleton toàn trang (`<LoadingStateScreen />`) mỗi lần người dùng đổi dropdown lọc hoặc chuyển trang bảng. Dùng `hasLoadedOnceRef = useRef(false)` để tách làm 2 cờ:
- **`isInitialLoading`:** Chỉ `true` ở lần tải đầu tiên $\rightarrow$ hiển thị `<LoadingStateScreen />`.
- **`isRefetching`:** `true` ở các lần đổi filter/search/page sau đó $\rightarrow$ giữ nguyên hàng bộ lọc và khung thẻ trên màn hình, khóa tạm control (`disabled={isRefetching}`) và làm mờ nhẹ vùng bảng (`opacity-60 pointer-events-none`) cho tới khi dữ liệu mới về.

---

## 5. Module Dùng Chung & Xử lý Lỗi Chuẩn

### 5.1. Các module dùng chung đã có sẵn
- **`src/layouts/useLayoutLogout.js`:** Hook trả về `{ isLoggingOut, handleLogout, handleSwitchAccount }` dùng chung cho cả 3 layout.
- **`src/layouts/layoutErrorHandler.js`:** Hàm `handleLayoutFetchError(err, { signal, clearSession, setError, notFoundMessage })` xử lý lỗi fetch cấp layout.
- **`src/components/UnsavedChangesModal.jsx`:** Modal xác nhận rời ngữ cảnh khi có dữ liệu chưa lưu (`isOpen`, `title`, `description`, `continueLabel`, `discardLabel`, `onContinue`, `onDiscard`, hỗ trợ phím `Esc` và click nền).
- **`src/utils/assignmentUtils.js`:** Hàm `groupAssignmentsByClass(items)` gộp danh sách phân công `(lớp, môn)` phẳng theo `classId`.
- **`src/constants/academicConstants.js`:** Chứa `SCORE_TYPES`, `TERMS` (`['HK1', 'HK2']`).

### 5.2. Bảng ánh xạ Trạng thái & Lỗi (`src/components/status`)
```jsx
import {
  EmptyStateScreen,
  ForbiddenScreen,
  LoadingStateScreen,
  NetworkErrorScreen,
  StatusStateCard,
} from '../../components/status';

```

| Tình huống API / Nghiệp vụ | Component / Hành động | Ghi chú triển khai |
| --- | --- | --- |
| Đang tải dữ liệu lần đầu (`isInitialLoading`) | `<LoadingStateScreen ... />` | Truyền `title`, `description`, `columns`, `rowsCount`, `showKpis={false}` nếu không có thẻ KPI. |
| Danh sách rỗng (`items.length === 0`) | `<EmptyStateScreen ... />` | Truyền `showFilters={false}` nếu trang đã tự render thanh bộ lọc riêng bên trên. |
| Lỗi `403 FORBIDDEN` | `<ForbiddenScreen ... />` | Truyền `userRole`, `userName`, `targetArea`, `onGoHome`, `onSwitchAccount` (trỏ về hành động logout về `/login`). |
| Lỗi `404 NOT_FOUND` | `<StatusStateCard variant="warning" ... />` | Prop `icon` nhận **React node (`<svg>`)**, không truyền chuỗi tên icon. |
| Lỗi mạng hoặc `500 INTERNAL_ERROR` | `<NetworkErrorScreen ... />` (khi tải trang)<br>

<br>hoặc Banner lỗi (khi submit) | Khi lỗi lúc lưu/gửi form, **giữ nguyên dữ liệu người dùng đã nhập** và hiện thông báo lỗi rõ ràng. |
| Lỗi `400 VALIDATION_ERROR` / `409 CONFLICT` | Hiển thị lỗi tại form / ô nhập liệu | Giữ nguyên dữ liệu nháp; với `409`, tải lại trạng thái mới nhất sau khi báo lỗi. |
| Lỗi `401 UNAUTHENTICATED` | Gọi `clearSession()` từ `AuthContext` | Đưa người dùng về `/login` và xóa dữ liệu phiên cũ. |

---

## 6. Quy chuẩn Giao diện, Bảng, Dropdown & Form

### 6.1. Nút bấm & Banner phản hồi

* **Nút hành động chính (Primary):** Chỉ dùng cho 1 hành động chính của màn hình/form (*Lưu điểm*, *Tạo tài khoản*, *Lưu phân công*):
```text
h-control-height px-5 rounded bg-primary-blue hover:bg-primary-blue-hover text-on-primary-blue font-body text-body-strong inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed

```


* **Nút hành động phụ (Secondary):** Dùng cho các nút còn lại (*Hủy*, *Xóa lọc*, *Tải lại*, *Chi tiết*, *Đóng*):
```text
h-control-height px-5 rounded bg-soft-blue text-text-primary border border-border-strong hover:bg-primary-blue/15 font-body text-body-strong inline-flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed

```


* **Nút xóa / hủy bỏ nguy hiểm (Danger Soft):**
```text
h-control-height px-4 rounded bg-danger-soft text-on-danger-soft border border-danger/30 hover:bg-danger/20 font-body text-body-strong transition-colors duration-state-change cursor-pointer

```


* **Banner thông báo:**
* Thành công: `bg-success-soft border border-success/30 text-on-success-soft rounded px-4 py-3` (hoặc `info-soft` cho thông báo hệ thống).
* Cảnh báo: `bg-warning-soft border border-warning/40 text-on-warning-soft rounded px-4 py-3`.
* Lỗi: `bg-danger-soft border border-danger/30 text-on-danger-soft rounded px-4 py-3`.



### 6.2. Quy tắc Bảng (`<table>`) & Cỡ chữ

* **Không dùng `font-mono` / `text-mono-sm` trong bảng** (cỡ chữ quá nhỏ, khó đọc). Luôn dùng `font-body text-body-strong` (tên, tiêu đề chính) và `font-body text-body-md tabular-nums` (mã số, điểm số, ngày tháng).
* Bảng bọc trong `border border-border-strong rounded-md overflow-x-auto bg-surface`.
* Ghim cứng cột định danh đầu tiên bằng `md:sticky md:left-0 md:z-10` (kèm nền `bg-soft-blue` ở `<thead>` và `bg-surface group-hover:bg-background` ở `<tbody>`) để cuộn ngang trên mobile không mất tên.

### 6.3. Quy tắc Dropdown (`<select>`) & Validate Form

* **Dropdown 1 dòng:** Mọi thẻ `<select>` phải có `truncate whitespace-nowrap overflow-hidden` (chấp nhận cắt bớt chữ nếu dài, không để chữ rớt 2 dòng làm lệch hàng lọc).
* **Chiều cao & Responsive bộ lọc:** Control cao `h-control-height` (`44px`), hàng bộ lọc dùng `grid-cols-1 md:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3`.
* **Validate `onBlur`:** Kiểm tra hợp lệ và bật thông báo lỗi khi người dùng rời khỏi ô (`onBlur`) hoặc bấm Submit. Trong lúc đang gõ (`onChange`), không bật lỗi mới nhưng tắt viền đỏ ngay lập tức nếu ô đang lỗi được sửa lại đúng.
* **Ngày giờ:** Ngày nghiệp vụ gửi API định dạng `YYYY-MM-DD` (hiển thị `DD/MM/YYYY`); timestamp ISO 8601 UTC chuyển sang giờ Việt Nam (`Asia/Ho_Chi_Minh`).

---

## 7. Checklist trước khi hoàn thành một màn hình

* [ ] File tách gọn (`< 200` dòng/file), không lặp lại Header/Sidebar/Footer và không tạo hook wrapper trung gian thừa.
* [ ] Service gọi `api.*` không có `/api` và truyền trực tiếp payload (không bọc `{ body }`).
* [ ] Chuẩn hóa ID qua `src/utils/ids.js` (`getValidId` / `parseId`), đồng bộ `useOutletContext()` và URL query.
* [ ] Có `AbortController` cho request `GET` và tách `isInitialLoading` / `isRefetching` bằng `hasLoadedOnceRef` để chống nháy màn hình.
* [ ] Bảng dùng `text-body-strong` / `text-body-md tabular-nums` (không dùng `font-mono`), `<select>` dùng `truncate`.
* [ ] Khóa nút bấm (`disabled`) khi đang gửi request ghi và xử lý đủ các trạng thái qua `components/status`.
