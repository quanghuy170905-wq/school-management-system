package vn.actvn.school_management_system.grade;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import vn.actvn.school_management_system.common.exception.AppException;
import vn.actvn.school_management_system.grade.GradeViews.*;

/**
 * Tầng truy xuất điểm bằng SQL tham số hóa, giới hạn theo phân công lớp/môn.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * var grades = repository.findByClass(teacherId, classId, subjectId, "2024-2025", "HK1", null);
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>TeacherId phải lấy từ session; quyền chủ nhiệm đơn thuần không đủ để đọc/ghi điểm.</li>
 *   <li>Cả truy vấn đọc lẫn upsert đều nối teaching_assignments theo đúng teacher/class/subject.</li>
 *   <li>Service quản lý transaction và audit; repository không tự mở transaction riêng.</li>
 * </ul>
 */
@Repository
public class GradeRepository {
    /** Client thực thi truy vấn và lệnh ghi SQLite có tham số. */
    private final JdbcClient jdbc;

    /**
     * Khởi tạo repository điểm.
     *
     * @param jdbc client kết nối cơ sở dữ liệu do Spring inject
     */
    public GradeRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Tra cứu bảng điểm của một môn cho lớp được phân công.
     *
     * <p><b>Ghi chú:</b> Bộ lọc điểm đặt trong LEFT JOIN để giữ mọi học sinh của lớp;
     * học sinh chưa có điểm khớp trả grades rỗng. Lớp có phân công nhưng chưa có học sinh
     * trả items rỗng; không có phân công thì trả lỗi giống tài nguyên không tồn tại.
     *
     * @param teacherId ID giáo viên lấy từ session
     * @param classId ID lớp đã validate
     * @param subjectId ID môn đã validate
     * @param schoolYear năm học đã validate, hoặc null để không lọc
     * @param term học kỳ đã validate, hoặc null để không lọc
     * @param scoreType loại điểm đã validate, hoặc null để không lọc
     * @return bảng điểm nhóm theo học sinh, sắp theo mã học sinh rồi năm/kỳ/loại điểm
     * @throws AppException với mã {@code NOT_FOUND} nếu không có phân công lớp/môn phù hợp
     */
    public ClassGrades findByClass(long teacherId, long classId, long subjectId,
                                   String schoolYear, String term, String scoreType) {
        var rows = jdbc.sql("""
                SELECT s.id AS student_id, s.full_name AS student_name,
                       g.id, g.score_type, g.score, g.term, g.school_year
                FROM teaching_assignments ta
                JOIN classes c ON c.id = ta.class_id
                LEFT JOIN students s ON s.class_id = c.id
                LEFT JOIN grades g ON g.student_id = s.id AND g.subject_id = ta.subject_id
                    AND (:schoolYear IS NULL OR g.school_year = :schoolYear)
                    AND (:term IS NULL OR g.term = :term)
                    AND (:scoreType IS NULL OR g.score_type = :scoreType)
                WHERE ta.teacher_id = :teacherId AND ta.class_id = :classId AND ta.subject_id = :subjectId
                ORDER BY s.student_code, s.id, g.school_year, g.term,
                         CASE g.score_type WHEN 'TX1' THEN 1 WHEN 'TX2' THEN 2 WHEN 'GK' THEN 3 ELSE 4 END, g.id
                """).param("teacherId", teacherId).param("classId", classId).param("subjectId", subjectId)
                .param("schoolYear", schoolYear).param("term", term).param("scoreType", scoreType)
                .query((rs, row) -> new ClassRow(rs.getString("student_id"), rs.getString("student_name"),
                        rs.getString("id") == null ? null : new Cell(rs.getString("id"),
                                rs.getString("score_type"), rs.getBigDecimal("score"),
                                rs.getString("term"), rs.getString("school_year")))).list();
        if (rows.isEmpty()) throw AppException.notFound();
        var students = new LinkedHashMap<String, StudentGrades>();
        for (var row : rows) {
            if (row.studentId() == null) continue;
            var student = students.computeIfAbsent(row.studentId(), id ->
                    new StudentGrades(id, row.studentName(), new ArrayList<>()));
            if (row.cell() != null) student.grades().add(row.cell());
        }
        return new ClassGrades(String.valueOf(classId), String.valueOf(subjectId),
                students.values().stream().map(s -> new StudentGrades(s.studentId(), s.studentName(),
                        java.util.List.copyOf(s.grades()))).toList());
    }

    /**
     * Đọc snapshot một ô điểm đồng thời kiểm tra phân công và lớp của học sinh.
     *
     * <p><b>Ghi chú:</b> Optional rỗng nghĩa là có quyền nhưng ô điểm chưa tồn tại,
     * không mang nghĩa thiếu quyền. Phân biệt này cho phép service chọn CREATE/UPDATE
     * cho audit mà không làm lộ sự tồn tại của học sinh ngoài phạm vi.
     *
     * @param teacherId ID giáo viên lấy từ session
     * @param classId ID lớp đã validate
     * @param subjectId ID môn đã validate
     * @param studentId ID học sinh phải thuộc lớp đang thao tác
     * @param schoolYear năm học của ô điểm
     * @param term học kỳ của ô điểm
     * @param scoreType loại điểm của ô
     * @return snapshot hiện tại, hoặc Optional rỗng nếu có quyền nhưng chưa có ô điểm
     * @throws AppException với mã {@code NOT_FOUND} nếu thiếu phân công hoặc học sinh ngoài lớp/không tồn tại
     */
    public Optional<Grade> findCurrent(long teacherId, long classId, long subjectId, long studentId,
                                       String schoolYear, String term, String scoreType) {
        var rows = jdbc.sql("""
                SELECT g.id, g.student_id, g.subject_id, g.score_type, g.score, g.term, g.school_year
                FROM students s
                JOIN teaching_assignments ta ON ta.class_id = s.class_id
                    AND ta.teacher_id = :teacherId AND ta.subject_id = :subjectId
                LEFT JOIN grades g ON g.student_id = s.id AND g.subject_id = ta.subject_id
                    AND g.school_year = :schoolYear AND g.term = :term AND g.score_type = :scoreType
                WHERE s.id = :studentId AND s.class_id = :classId
                """).param("teacherId", teacherId).param("classId", classId).param("subjectId", subjectId)
                .param("studentId", studentId).param("schoolYear", schoolYear).param("term", term)
                .param("scoreType", scoreType).query((rs, row) -> new GradeRow(
                        rs.getString("id") == null ? null : new Grade(rs.getString("id"),
                                rs.getString("student_id"), rs.getString("subject_id"), rs.getString("score_type"),
                                rs.getBigDecimal("score"), rs.getString("term"), rs.getString("school_year")))).list();
        if (rows.isEmpty()) throw AppException.notFound();
        return Optional.ofNullable(rows.getFirst().grade());
    }

    /**
     * Tạo hoặc cập nhật điểm theo khóa học sinh/môn/năm/kỳ/loại điểm.
     *
     * <p><b>Ghi chú:</b>
     * <ul>
     *   <li>INSERT SELECT kiểm tra phân công và lớp học sinh ngay trong câu lệnh ghi.</li>
     *   <li>ON CONFLICT chỉ cập nhật score, updated_by và updated_at của ô điểm đã có.</li>
     *   <li>Phải gọi trong transaction của {@link GradeService#save} để cùng rollback với audit.</li>
     * </ul>
     *
     * @param teacherId ID giáo viên lấy từ session, đồng thời là người cập nhật
     * @param classId ID lớp đã validate
     * @param subjectId ID môn đã validate
     * @param studentId ID học sinh đã validate, phải thuộc lớp
     * @param schoolYear năm học đã validate dạng YYYY-YYYY
     * @param term học kỳ đã validate
     * @param scoreType loại điểm đã validate
     * @param score điểm đã validate trong khoảng 0–10, tối đa hai chữ số thập phân
     * @param updatedAt thời điểm cập nhật ISO 8601 UTC do server tạo
     * @throws AppException với mã {@code NOT_FOUND} nếu câu lệnh không tác động đúng một dòng
     * @throws org.springframework.dao.DataAccessException nếu thao tác cơ sở dữ liệu thất bại
     */
    public void upsert(long teacherId, long classId, long subjectId, long studentId, String schoolYear,
                       String term, String scoreType, BigDecimal score, String updatedAt) {
        // Repeat the assignment and class constraints in the mutation itself. All
        // values, including updated_by, come from validated input or the session.
        int changed = jdbc.sql("""
                INSERT INTO grades (student_id, subject_id, school_year, term, score_type, score, updated_by, updated_at)
                SELECT s.id, ta.subject_id, :schoolYear, :term, :scoreType, :score, :teacherId, :updatedAt
                FROM students s
                JOIN teaching_assignments ta ON ta.class_id = s.class_id
                    AND ta.teacher_id = :teacherId AND ta.subject_id = :subjectId
                WHERE s.id = :studentId AND s.class_id = :classId
                ON CONFLICT (student_id, subject_id, school_year, term, score_type)
                DO UPDATE SET score = excluded.score, updated_by = excluded.updated_by, updated_at = excluded.updated_at
                """).param("teacherId", teacherId).param("classId", classId).param("subjectId", subjectId)
                .param("studentId", studentId).param("schoolYear", schoolYear).param("term", term)
                .param("scoreType", scoreType).param("score", score).param("updatedAt", updatedAt).update();
        if (changed != 1) throw AppException.notFound();
    }

    /**
     * Dòng JOIN nội bộ trước khi gom điểm theo học sinh.
     *
     * @param studentId ID học sinh dạng string, null nếu lớp chưa có học sinh
     * @param studentName tên học sinh, null tương ứng với studentId
     * @param cell ô điểm, null nếu chưa có điểm khớp bộ lọc
     */
    private record ClassRow(String studentId, String studentName, Cell cell) {}

    /**
     * Dòng nội bộ phân biệt chưa có điểm với không có quyền truy cập.
     *
     * @param grade snapshot điểm, hoặc null nếu có quyền nhưng chưa có ô điểm
     */
    private record GradeRow(Grade grade) {}
}
