package vn.actvn.school_management_system.grade;

import java.math.BigDecimal;
import java.util.List;

/**
 * Tập DTO dùng cho bảng điểm giáo viên, kết quả lưu và snapshot audit.
 *
 * <p><b>Ghi chú:</b> ID luôn là string; mỗi ô giữ năm/kỳ để phân biệt khi GET
 * không lọc. DTO không chứa session hoặc thông tin tài khoản nội bộ.
 */
public final class GradeViews {
    /** Không tạo instance vì lớp chỉ chứa các kiểu DTO. */
    private GradeViews() {}

    /**
     * Snapshot đầy đủ một ô điểm, dùng cho response lưu và giá trị trước/sau trong audit.
     *
     * @param id ID điểm dạng string
     * @param studentId ID học sinh dạng string
     * @param subjectId ID môn dạng string
     * @param scoreType loại điểm TX1/TX2/GK/CK
     * @param score điểm số từ 0 đến 10
     * @param term học kỳ HK1/HK2
     * @param schoolYear năm học của ô điểm dạng YYYY-YYYY
     */
    public record Grade(String id, String studentId, String subjectId, String scoreType,
                        BigDecimal score, String term, String schoolYear) {}

    /**
     * Ô điểm lồng trong một học sinh của bảng điểm lớp.
     *
     * @param id ID điểm dạng string
     * @param scoreType loại điểm TX1/TX2/GK/CK
     * @param score điểm số từ 0 đến 10
     * @param term học kỳ HK1/HK2
     * @param schoolYear năm học của ô điểm dạng YYYY-YYYY
     */
    public record Cell(String id, String scoreType, BigDecimal score, String term, String schoolYear) {}

    /**
     * Một học sinh cùng các ô điểm khớp bộ lọc trong bảng điểm lớp.
     *
     * @param studentId ID học sinh dạng string
     * @param studentName họ tên học sinh
     * @param grades các ô điểm; rỗng nếu chưa có dữ liệu khớp bộ lọc
     */
    public record StudentGrades(String studentId, String studentName, List<Cell> grades) {}

    /**
     * Phần data của response tra cứu điểm theo lớp/môn.
     *
     * @param classId ID lớp dạng string
     * @param subjectId ID môn dạng string
     * @param items toàn bộ học sinh trong lớp; rỗng nếu lớp có quyền nhưng chưa có học sinh
     */
    public record ClassGrades(String classId, String subjectId, List<StudentGrades> items) {}
}
