package vn.actvn.school_management_system.student;

import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.actvn.school_management_system.auth.AuthUser;
import vn.actvn.school_management_system.common.response.ApiResponse;

/**
 * Controller cung cấp API học sinh, điểm và thời khóa biểu dành cho phụ huynh.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * GET /api/students
 * GET /api/students/1/grades?schoolYear=2024-2025&term=HK1&subjectId=1
 * GET /api/students/1/timetable?schoolYear=2024-2025&term=HK1
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Yêu cầu session đã đăng nhập với vai trò {@code PARENT}.</li>
 *   <li>ID phụ huynh lấy từ {@link AuthUser} trong session, không nhận từ client.</li>
 *   <li>Quan hệ phụ huynh – học sinh được ràng buộc ngay trong SQL của repository.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/students")
@PreAuthorize("hasRole('PARENT')")
public class StudentController {
    /** Service kiểm tra tham số và tra cứu dữ liệu của học sinh đã liên kết. */
    private final StudentService service;

    /**
     * Khởi tạo controller với service học sinh.
     *
     * @param service service xử lý luồng phụ huynh
     */
    public StudentController(StudentService service) {
        this.service = service;
    }

    /**
     * Trả danh sách con đã liên kết với phụ huynh đang đăng nhập.
     *
     * @param user principal do Spring Security lấy từ session
     * @return envelope chứa {@code items}; danh sách rỗng nếu chưa có liên kết
     */
    @GetMapping
    public ApiResponse<?> list(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(Map.of("items", service.list(user.id())));
    }

    /**
     * Tra cứu điểm của một học sinh thuộc phụ huynh hiện tại.
     *
     * <p><b>Ghi chú:</b> Bỏ query để lấy tất cả dữ liệu; query được gửi nhưng rỗng
     * bị từ chối. Học sinh có liên kết nhưng chưa có điểm phù hợp trả {@code items:[]}.
     *
     * @param user principal chứa ID phụ huynh đang đăng nhập
     * @param id ID học sinh dạng chuỗi số nguyên dương
     * @param schoolYear năm học {@code YYYY-YYYY}, hoặc {@code null} nếu không lọc
     * @param term học kỳ {@code HK1}/{@code HK2}, hoặc {@code null} nếu không lọc
     * @param subjectId ID môn dạng chuỗi số nguyên dương, hoặc {@code null} nếu không lọc
     * @return envelope chứa {@code studentId} và danh sách điểm
     * @throws vn.actvn.school_management_system.common.exception.AppException nếu tham số sai
     *         hoặc học sinh không tồn tại/không có liên kết với phụ huynh
     */
    @GetMapping("/{id}/grades")
    public ApiResponse<?> grades(@AuthenticationPrincipal AuthUser user, @PathVariable String id,
            @RequestParam(required = false) String schoolYear, @RequestParam(required = false) String term,
            @RequestParam(required = false) String subjectId) {
        return ApiResponse.ok(service.grades(user.id(), id, schoolYear, term, subjectId));
    }

    /**
     * Tra cứu thời khóa biểu theo lớp hiện tại của học sinh đã liên kết.
     *
     * @param user principal chứa ID phụ huynh đang đăng nhập
     * @param id ID học sinh dạng chuỗi số nguyên dương
     * @param schoolYear năm học {@code YYYY-YYYY}, hoặc {@code null} nếu không lọc
     * @param term học kỳ {@code HK1}/{@code HK2}, hoặc {@code null} nếu không lọc
     * @return envelope chứa {@code studentId} và các tiết học; danh sách có thể rỗng
     * @throws vn.actvn.school_management_system.common.exception.AppException nếu tham số sai
     *         hoặc học sinh không tồn tại/không có liên kết với phụ huynh
     */
    @GetMapping("/{id}/timetable")
    public ApiResponse<?> timetable(@AuthenticationPrincipal AuthUser user, @PathVariable String id,
            @RequestParam(required = false) String schoolYear, @RequestParam(required = false) String term) {
        return ApiResponse.ok(service.timetable(user.id(), id, schoolYear, term));
    }
}
