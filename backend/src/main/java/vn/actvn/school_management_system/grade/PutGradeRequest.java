package vn.actvn.school_management_system.grade;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;

/**
 * Body nhập/sửa một ô điểm qua {@code PUT /api/grades}.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * {"classId":"1","subjectId":"1","studentId":"1","scoreType":"TX1",
 *  "term":"HK1","schoolYear":"2024-2025","score":8.25}
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Controller dùng Bean Validation; service kiểm tra miền số của các ID.</li>
 *   <li>Repository kiểm tra học sinh thuộc lớp và giáo viên được phân công đúng lớp/môn.</li>
 *   <li>ID điểm, người cập nhật và thời gian do server đặt; không nhận các field này từ client.</li>
 *   <li>Score bắt buộc, không dùng null để xóa; không gửi cả bảng trong một request.</li>
 * </ul>
 *
 * @param classId ID lớp dạng chuỗi số nguyên dương
 * @param subjectId ID môn dạng chuỗi số nguyên dương
 * @param studentId ID học sinh dạng chuỗi số nguyên dương
 * @param scoreType loại điểm, chỉ TX1/TX2/GK/CK
 * @param term học kỳ, chỉ HK1/HK2
 * @param schoolYear năm học dạng YYYY-YYYY
 * @param score điểm từ 0 đến 10, tối đa hai chữ số sau dấu thập phân
 */
public record PutGradeRequest(
        @NotBlank @Pattern(regexp = "[0-9]+") String classId,
        @NotBlank @Pattern(regexp = "[0-9]+") String subjectId,
        @NotBlank @Pattern(regexp = "[0-9]+") String studentId,
        @NotNull @Pattern(regexp = "TX1|TX2|GK|CK") String scoreType,
        @NotNull @Pattern(regexp = "HK1|HK2") String term,
        @NotNull @Pattern(regexp = "[0-9]{4}-[0-9]{4}") String schoolYear,
        @NotNull @DecimalMin("0") @DecimalMax("10") @Digits(integer = 2, fraction = 2) BigDecimal score
) {}
