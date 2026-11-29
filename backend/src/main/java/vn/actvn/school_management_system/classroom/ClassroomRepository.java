package vn.actvn.school_management_system.classroom;

import java.util.List;
import java.util.Objects;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import vn.actvn.school_management_system.common.exception.AppException;

/**
 * Tầng truy vấn lớp và học sinh theo quan hệ chủ nhiệm/phân công giảng dạy.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * var classes = repository.findForTeacher(teacherId);
 * var students = repository.findStudents(teacherId, classId);
 * }</pre>
 *
 * <p><b>Ghi chú:</b> Dùng {@link JdbcClient} với tham số ràng buộc; quyền truy cập
 * nằm trong SQL. Quan hệ chủ nhiệm không thay thế phân công môn khi tra cứu/ghi điểm.
 */
@Repository
public class ClassroomRepository {
    /** Client thực thi SQL tham số hóa. */
    private final JdbcClient jdbc;

    /**
     * Khởi tạo repository lớp học.
     *
     * @param jdbc client kết nối SQLite do Spring inject
     */
    public ClassroomRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Một cặp lớp/môn của giáo viên, hoặc lớp chỉ có quan hệ chủ nhiệm.
     *
     * @param classId ID lớp dạng string
     * @param className tên lớp hiển thị
     * @param subjectId ID môn dạng string; null nếu giáo viên chỉ chủ nhiệm lớp
     * @param subjectName tên môn; null tương ứng với subjectId
     * @param isHomeroom true nếu giáo viên đang là GVCN của lớp
     */
    public record TeachingClass(String classId, String className, String subjectId,
                                String subjectName, boolean isHomeroom) {}

    /**
     * Thông tin tối thiểu của học sinh dùng cho roster giáo viên.
     *
     * @param id ID học sinh dạng string
     * @param fullName họ tên học sinh
     * @param studentCode mã học sinh
     */
    public record Student(String id, String fullName, String studentCode) {}

    /**
     * Lấy các lớp chủ nhiệm và môn được phân công cho đúng giáo viên.
     *
     * <p><b>Ghi chú:</b> LEFT JOIN chỉ nối phân công của teacherId hiện tại;
     * GVCN không nhìn thấy phân công môn thuộc giáo viên khác qua kết quả này.
     *
     * @param teacherId ID giáo viên lấy từ session
     * @return danh sách sắp theo mã lớp và mã môn; rỗng nếu chưa có quan hệ nào
     */
    public List<TeachingClass> findForTeacher(long teacherId) {
        // A homeroom-only class has one row with null subject fields. Assignments
        // belonging to other teachers must never be exposed through the homeroom relation.
        return jdbc.sql("""
                SELECT c.id AS class_id, c.name AS class_name, sub.id AS subject_id,
                       sub.name AS subject_name, c.homeroom_teacher_id = :teacherId AS is_homeroom
                FROM classes c
                LEFT JOIN teaching_assignments ta ON ta.class_id = c.id AND ta.teacher_id = :teacherId
                LEFT JOIN subjects sub ON sub.id = ta.subject_id
                WHERE c.homeroom_teacher_id = :teacherId OR ta.id IS NOT NULL
                ORDER BY c.class_code, c.id, sub.subject_code, sub.id
                """).param("teacherId", teacherId).query((rs, row) -> new TeachingClass(
                rs.getString("class_id"), rs.getString("class_name"), rs.getString("subject_id"),
                rs.getString("subject_name"), rs.getBoolean("is_homeroom"))).list();
    }

    /**
     * Lấy học sinh nếu giáo viên là GVCN hoặc có phân công môn tại lớp.
     *
     * <p><b>Ghi chú:</b> EXISTS tránh nhân bản học sinh khi giáo viên dạy nhiều môn.
     * LEFT JOIN giữ được lớp có quyền nhưng chưa có học sinh, để trả danh sách rỗng.
     *
     * @param teacherId ID giáo viên lấy từ session
     * @param classId ID lớp đã validate
     * @return roster sắp theo mã học sinh rồi ID
     * @throws AppException với mã {@code NOT_FOUND} nếu lớp không tồn tại hoặc thiếu quan hệ
     */
    public List<Student> findStudents(long teacherId, long classId) {
        var rows = jdbc.sql("""
                SELECT s.id, s.full_name, s.student_code
                FROM classes c
                LEFT JOIN students s ON s.class_id = c.id
                WHERE c.id = :classId AND (c.homeroom_teacher_id = :teacherId OR EXISTS (
                    SELECT 1 FROM teaching_assignments ta
                    WHERE ta.class_id = c.id AND ta.teacher_id = :teacherId
                ))
                ORDER BY s.student_code, s.id
                """).param("teacherId", teacherId).param("classId", classId)
                .query((rs, row) -> new StudentRow(rs.getString("id") == null ? null : new Student(
                        rs.getString("id"), rs.getString("full_name"), rs.getString("student_code")))).list();
        if (rows.isEmpty()) throw AppException.notFound();
        return rows.stream().map(StudentRow::student).filter(Objects::nonNull).toList();
    }

    /**
     * Dòng nội bộ phân biệt lớp rỗng với lớp ngoài phạm vi truy cập.
     *
     * @param student học sinh đã ánh xạ, hoặc null cho lớp có quyền nhưng chưa có học sinh
     */
    private record StudentRow(Student student) {}
}
