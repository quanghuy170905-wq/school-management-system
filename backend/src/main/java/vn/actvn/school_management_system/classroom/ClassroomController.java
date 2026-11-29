package vn.actvn.school_management_system.classroom;

import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.actvn.school_management_system.auth.AuthUser;
import vn.actvn.school_management_system.common.response.ApiResponse;
import vn.actvn.school_management_system.common.util.ApiParameters;

/**
 * Controller tra cứu lớp/môn phụ trách và danh sách học sinh dành cho giáo viên.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * GET /api/teacher/classes
 * GET /api/classes/1/students
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Chỉ tài khoản {@code TEACHER} có session hợp lệ được truy cập.</li>
 *   <li>ID giáo viên lấy từ {@link AuthUser}; client chỉ cung cấp ID lớp cần xem.</li>
 *   <li>Xem roster yêu cầu là GVCN hoặc được phân công ít nhất một môn tại lớp.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('TEACHER')")
public class ClassroomController {
    /** Repository giới hạn dữ liệu theo quan hệ chủ nhiệm hoặc phân công của giáo viên. */
    private final ClassroomRepository repository;

    /**
     * Khởi tạo controller lớp học.
     *
     * @param repository repository tra cứu lớp và học sinh
     */
    public ClassroomController(ClassroomRepository repository) {
        this.repository = repository;
    }

    /**
     * Liệt kê lớp chủ nhiệm và các cặp lớp/môn được phân công cho giáo viên hiện tại.
     *
     * @param user principal của giáo viên đang đăng nhập
     * @return envelope chứa {@code items}; lớp chỉ chủ nhiệm có hai field môn là null
     */
    @GetMapping("/teacher/classes")
    public ApiResponse<?> classes(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(Map.of("items", repository.findForTeacher(user.id())));
    }

    /**
     * Lấy roster của lớp sau khi validate ID và kiểm tra quan hệ ngay trong SQL.
     *
     * @param user principal chứa ID giáo viên đang đăng nhập
     * @param id ID lớp dạng chuỗi số nguyên dương
     * @return envelope chứa danh sách học sinh; lớp có quyền nhưng chưa có học sinh trả danh sách rỗng
     * @throws vn.actvn.school_management_system.common.exception.AppException với mã
     *         {@code VALIDATION_ERROR} nếu ID sai, {@code NOT_FOUND} nếu lớp không tồn tại hoặc ngoài phạm vi
     */
    @GetMapping("/classes/{id}/students")
    public ApiResponse<?> students(@AuthenticationPrincipal AuthUser user, @PathVariable String id) {
        return ApiResponse.ok(Map.of("items", repository.findStudents(user.id(), ApiParameters.id(id))));
    }
}
