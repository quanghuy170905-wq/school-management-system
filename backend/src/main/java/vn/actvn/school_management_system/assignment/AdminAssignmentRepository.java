package vn.actvn.school_management_system.assignment;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class AdminAssignmentRepository {
    private final JdbcClient jdbc;

    public AdminAssignmentRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record AssignmentItem(String teacherId, String classId, String subjectId) {}
    public record AssignmentRow(long id, String teacherId, String classId, String subjectId) {}

    public List<AssignmentItem> findAll(Long classId, Long teacherId) {
        StringBuilder sql = new StringBuilder(
                "SELECT teacher_id, class_id, subject_id FROM teaching_assignments WHERE 1 = 1"
        );
        List<Object> params = new ArrayList<>();

        if (classId != null) {
            sql.append(" AND class_id = ?");
            params.add(classId);
        }
        if (teacherId != null) {
            sql.append(" AND teacher_id = ?");
            params.add(teacherId);
        }
        sql.append(" ORDER BY class_id, subject_id, teacher_id");

        var spec = jdbc.sql(sql.toString());
        for (int i = 0; i < params.size(); i++) {
            spec = spec.param(i + 1, params.get(i));
        }
        return spec.query((rs, row) -> new AssignmentItem(
                rs.getString("teacher_id"),
                rs.getString("class_id"),
                rs.getString("subject_id")
        )).list();
    }

    public Optional<AssignmentRow> findOne(long teacherId, long classId, long subjectId) {
        return jdbc.sql("""
                SELECT id, teacher_id, class_id, subject_id
                FROM teaching_assignments
                WHERE teacher_id = :teacherId AND class_id = :classId AND subject_id = :subjectId
                """)
                .param("teacherId", teacherId)
                .param("classId", classId)
                .param("subjectId", subjectId)
                .query((rs, row) -> new AssignmentRow(
                        rs.getLong("id"),
                        rs.getString("teacher_id"),
                        rs.getString("class_id"),
                        rs.getString("subject_id")
                ))
                .optional();
    }

    public boolean existsTeacherById(long teacherId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM users WHERE id = :id AND role = 'TEACHER'")
                .param("id", teacherId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public boolean existsClassById(long classId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM classes WHERE id = :id")
                .param("id", classId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public boolean existsSubjectById(long subjectId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM subjects WHERE id = :id")
                .param("id", subjectId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public long insert(long teacherId, long classId, long subjectId) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.sql("""
                INSERT INTO teaching_assignments (teacher_id, class_id, subject_id)
                VALUES (:teacherId, :classId, :subjectId)
                """)
                .param("teacherId", teacherId)
                .param("classId", classId)
                .param("subjectId", subjectId)
                .update(keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Failed to retrieve generated assignment ID");
        return key.longValue();
    }

    public int deleteById(long id) {
        return jdbc.sql("DELETE FROM teaching_assignments WHERE id = :id")
                .param("id", id)
                .update();
    }
}