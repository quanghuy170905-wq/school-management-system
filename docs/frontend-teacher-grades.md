# Frontend giáo viên T-01–T-04 — bản xử lý conflict 14/12/2026

Nhánh local: codex/frontend-teacher; đã merge upstream/main 178f515.
Bản sửa conflict chỉ lưu local, chưa push lên PR theo yêu cầu.

## Chạy

Mở terminal trong frontend:

    npm ci
    npm run dev

Mở http://localhost:5173; backend cần chạy http://localhost:8080. Vite proxy /api,
session cookie được gửi bằng credentials include. Source không có mock API.

## Chuẩn chung đã áp dụng

- Theo docs/ui/frontend_ui_guidelines.md, docs/ui/systemStatus.md và .agent/rules/frontend-rules.md.
- JavaScript, React, Tailwind; Page quản lý state/API, View nhận props. Không viết JSDoc mới trong UI.
- Dùng layout/header/sidebar/footer và components/status sẵn có; không sửa cấu trúc component chung.
- Chữ trong bảng dùng text-body-strong và text-body-md; không dùng text-mono-* ở các bảng được triển khai/cập nhật.
- Input/select/button 44px; card 12px; bảng cuộn ngang, cột học sinh ghim trái.
- Dùng nguyên layout từ main; không thay đổi kích thước hoặc hành vi khung dùng chung.
- Tái sử dụng constants/academicConstants.js và utils/assignmentUtils.js khi phù hợp.

## Chức năng

- Giữ T-01–T-03 hiện có của upstream: TeacherClassesPage/View, TeacherStudentsPage/View,
  TeacherGradesPage/View cùng grades/*, classroomService/gradeService/subjectService,
  academicConstants/assignmentUtils/gradeUtils. Giữ nguyên cả typography và chức năng từ main.
- Thêm /teacher/attendance?classId=1&date=2026-12-11 (T-04) qua TeacherAttendancePage/View.
- T-04 nhập groupAssignmentsByClass từ utils/assignmentUtils.js để chỉ chọn lớp GVCN;
  dùng components/UnsavedChangesModal.jsx cho rời trang/đổi lớp/ngày/đăng xuất còn nháp.
- Dữ liệu từ GET /api/classes/:id/students và GET /api/classes/:id/attendance?date=.
  Không tự đánh dấu có mặt khi chưa có bản ghi. Có thao tác rõ ràng điền ô trống có mặt.
- PUT /api/classes/:id/attendance gửi {date,items:[{studentId,status}]} cho các học sinh
  đã thay đổi. Không gửi actor hay note; trạng thái PRESENT/EXCUSED/UNEXCUSED/LATE.
- Ngày nghiệp vụ YYYY-MM-DD, hôm nay theo Asia/Ho_Chi_Minh, chỉ T2–T6, không tương lai.
  Mở cuối tuần mặc định dùng ngày học gần nhất; cho phép điểm danh bù.
- Khóa nhập và chuyển ngữ cảnh khi đang lưu, không tự retry PUT. 400 giữ nháp;
  401 xóa phiên; 403/404 ẩn bảng và yêu cầu tải lại quyền. Mất mạng/500/409 yêu cầu
  GET đối chiếu đúng lớp/ngày trước lưu tiếp, bỏ nháp đã khớp server và giữ nháp còn lại.
- constants/attendance.js chứa enum/labels; attendanceUtils.js xử lý ngày và đối chiếu;
  attendanceService.js chỉ gọi API. Không lưu nháp dữ liệu học sinh vào localStorage.
- Seed GVCN: gv.lyluan@actvn.edu.vn / Demo@2026.

LƯU Ý BACKEND T-04: upstream hiện chưa có controller API điểm danh. Frontend đã nối
đúng contract GET/PUT nhưng cần backend triển khai các endpoint này mới dùng dữ liệu thật.
Kiểm thử trình duyệt của T-04 hiện dùng API fixtures, không phải end-to-end backend thật.

## Phạm vi bản sửa conflict

- Giữ nguyên nội dung tất cả file đã có trên main. AppRouter.jsx chỉ thêm import/route cho tính năng mới.
- Không đổi BrowserRouter, tên import AdminAuditLogsPage, route Admin, layout, component chung hoặc T-01–T-03.
- Dịch vụ phụ huynh dùng parentAcademicService.js, không ghi đè studentService.js của Admin.
- T-04 bảo vệ bản nháp bên trong module điểm danh, không yêu cầu đổi router/layout dùng chung.
- Chạy test bằng node --test tests/*.test.js; giữ nguyên package.json từ main.
- Build toàn ứng dụng hiện bị chặn bởi ba service Admin trên main import ./apiClient chưa tồn tại.
- Kiểm tra trình duyệt dùng alias chỉ trong fixture cho apiClient bị thiếu; không thêm alias vào source.
- Modal T-04 đã kiểm tra đổi lớp/ngày, link sidebar, đăng xuất và Back/Forward khi còn nháp.
- Hai nhánh vẫn riêng biệt. Khi ghép cả hai, giữ cả import/route được thêm trong AppRouter.jsx.
- Rà yêu cầu: T-04 dùng getValidId từ utils/id.js hiện có, validate ngày khi blur, truncate dropdown,
  và loại các dòng đã khớp baseline khi điền ô trống có mặt. 4 unit test và browser fixture T-04 đạt.
- T-01–T-03 chỉ kiểm tra, giữ nguyên source: phát hiện T-03 mất giá trị nháp khi PUT trả 400,
  cùng lỗi mạng lúc tải lần đầu trong fixture (Thử lại tải được). Chưa sửa các file main này.
- Layout main hiện sidebar 256px, header 80px không sticky, drawer không đóng bằng Esc;
  các điểm này chưa đạt quy chuẩn responsive, được giữ nguyên theo yêu cầu không sửa code cũ.
