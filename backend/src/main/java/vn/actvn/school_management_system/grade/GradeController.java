package vn.actvn.school_management_system.grade;

import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.actvn.school_management_system.auth.AuthUser;
import vn.actvn.school_management_system.common.response.ApiResponse;

/**
 * Controller tra cứu bảng điểm lớp và nhập/sửa từng ô điểm dành cho giáo viên.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * GET /api/classes/1/grades?subjectId=1&schoolYear=2024-2025&term=HK1
 * PUT /api/grades
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Chỉ {@code TEACHER} được truy cập; GVCN vẫn phải có phân công đúng lớp/môn.</li>
 *   <li>TeacherId lấy từ session, không nhận actor hoặc thời gian cập nhật trong body.</li>
 *   <li>Mỗi PUT xử lý một ô; service đảm bảo điểm và audit log trong cùng transaction.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('TEACHER')")
public class GradeController {
    /** Service kiểm tra bộ lọc và xử lý transaction ghi điểm/audit. */
    private final GradeService service;

    /**
     * Khởi tạo controller điểm.
     *
     * @param service service xử lý điểm theo phân công giảng dạy
     */
    public GradeController(GradeService service) {
        this.service = service;
    }

    /**
     * Lấy điểm theo môn cho toàn bộ học sinh thuộc lớp được phân công.
     *
     * @param user principal của giáo viên đang đăng nhập
     * @param id ID lớp dạng chuỗi số nguyên dương
     * @param subjectId ID môn bắt buộc, dạng chuỗi số nguyên dương
     * @param schoolYear năm học {@code YYYY-YYYY}, hoặc null để không lọc
     * @param term {@code HK1}/{@code HK2}, hoặc null để không lọc
     * @param scoreType {@code TX1}/{@code TX2}/{@code GK}/{@code CK}, hoặc null để không lọc
     * @return envelope chứa classId, subjectId và danh sách học sinh kèm điểm
     * @throws vn.actvn.school_management_system.common.exception.AppException nếu tham số sai
     *         hoặc không có phân công phù hợp với lớp/môn
     */
    @GetMapping("/classes/{id}/grades")
    public ApiResponse<?> grades(@AuthenticationPrincipal AuthUser user, @PathVariable String id,
            @RequestParam String subjectId, @RequestParam(required = false) String schoolYear,
            @RequestParam(required = false) String term, @RequestParam(required = false) String scoreType) {
        return ApiResponse.ok(service.list(user.id(), id, subjectId, schoolYear, term, scoreType));
    }

    /**
     * Tạo hoặc cập nhật một ô điểm sau khi Bean Validation kiểm tra body.
     *
     * <p><b>Cách dùng:</b>
     * <pre>{@code
     * PUT /api/grades
     * Content-Type: application/json
     * Origin: http://localhost:5173
     *
     * {"classId":"1","subjectId":"1","studentId":"1","scoreType":"TX1",
     *  "term":"HK1","schoolYear":"2024-2025","score":8.25}
     * }</pre>
     *
     * @param user principal chứa ID giáo viên thực hiện thao tác
     * @param body thông tin một ô điểm, không chứa ID điểm/actor/timestamp do server quản lý
     * @return envelope chứa {@code grade} đã lưu với ID string
     * @throws vn.actvn.school_management_system.common.exception.AppException nếu ID sai,
     *         học sinh ngoài lớp hoặc giáo viên thiếu phân công đúng lớp/môn
     */
    @PutMapping("/grades")
    public ApiResponse<?> save(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody PutGradeRequest body) {
        return ApiResponse.ok(Map.of("grade", service.save(user.id(), body)));
    }
}
