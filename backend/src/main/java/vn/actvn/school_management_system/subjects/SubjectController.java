package vn.actvn.school_management_system.subjects;

import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.actvn.school_management_system.common.response.ApiResponse;

/**
 * Controller cung cấp danh mục môn học cho giáo viên và quản trị viên.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * GET /api/subjects
 * }</pre>
 *
 * <p><b>Ghi chú:</b> Yêu cầu session với vai trò {@code TEACHER} hoặc {@code ADMIN};
 * phụ huynh lấy thông tin môn từ API điểm/thời khóa biểu của con đã liên kết.
 */
@RestController
public class SubjectController {
    /** Repository đọc danh mục môn học. */
    private final SubjectRepository repository;

    /**
     * Khởi tạo controller danh mục môn.
     *
     * @param repository repository truy vấn môn học
     */
    public SubjectController(SubjectRepository repository) {
        this.repository = repository;
    }

    /**
     * Lấy toàn bộ môn học phục vụ lookup/chọn môn.
     *
     * @return envelope chứa {@code items} với ID string, tên và mã môn
     */
    @GetMapping("/api/subjects")
    @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
    public ApiResponse<?> list() {
        return ApiResponse.ok(Map.of("items", repository.findAll()));
    }
}
