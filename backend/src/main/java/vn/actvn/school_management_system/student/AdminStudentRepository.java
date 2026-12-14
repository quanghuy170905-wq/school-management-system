package vn.actvn.school_management_system.student;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class AdminStudentRepository {
    private final JdbcClient jdbc;

    public AdminStudentRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record StudentItem(String id, String studentCode, String fullName, String dateOfBirth, String classId) {}
    public record ParentStudentItem(String parentId, String studentId, String relationship) {}

    public List<StudentItem> findAllStudents(Long classId, String search) {
        StringBuilder sql = new StringBuilder(
                "SELECT id, student_code, full_name, date_of_birth, class_id FROM students WHERE 1 = 1"
        );
        List<Object> params = new ArrayList<>();

        if (classId != null) {
            sql.append(" AND class_id = ?");
            params.add(classId);
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (lower(full_name) LIKE ? OR lower(student_code) LIKE ?)");
            String kw = "%" + search.trim().toLowerCase() + "%";
            params.add(kw);
            params.add(kw);
        }
        sql.append(" ORDER BY student_code, id");

        var spec = jdbc.sql(sql.toString());
        for (int i = 0; i < params.size(); i++) {
            spec = spec.param(i + 1, params.get(i));
        }
        return spec.query((rs, row) -> new StudentItem(
                rs.getString("id"),
                rs.getString("student_code"),
                rs.getString("full_name"),
                rs.getString("date_of_birth"),
                rs.getString("class_id")
        )).list();
    }

    public Optional<StudentItem> findStudentById(long id) {
        return jdbc.sql("SELECT id, student_code, full_name, date_of_birth, class_id FROM students WHERE id = :id")
                .param("id", id)
                .query((rs, row) -> new StudentItem(
                        rs.getString("id"),
                        rs.getString("student_code"),
                        rs.getString("full_name"),
                        rs.getString("date_of_birth"),
                        rs.getString("class_id")
                ))
                .optional();
    }

    public boolean existsClassById(long classId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM classes WHERE id = :id")
                .param("id", classId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public boolean existsParentById(long parentId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM users WHERE id = :id AND role = 'PARENT'")
                .param("id", parentId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public boolean existsStudentById(long studentId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM students WHERE id = :id")
                .param("id", studentId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public long insertStudent(String studentCode, String fullName, String dateOfBirth, long classId) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.sql("""
                INSERT INTO students (student_code, full_name, date_of_birth, class_id)
                VALUES (:code, :name, :dob, :classId)
                """)
                .param("code", studentCode)
                .param("name", fullName)
                .param("dob", dateOfBirth)
                .param("classId", classId)
                .update(keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Failed to retrieve generated student ID");
        return key.longValue();
    }

    public int patchStudent(long id, String fullName, String dateOfBirth, Long classId) {
        List<String> sets = new ArrayList<>();
        List<Object> params = new ArrayList<>();

        if (fullName != null) { sets.add("full_name = ?"); params.add(fullName); }
        if (dateOfBirth != null) { sets.add("date_of_birth = ?"); params.add(dateOfBirth); }
        if (classId != null) { sets.add("class_id = ?"); params.add(classId); }
        if (sets.isEmpty()) return 0;

        params.add(id);
        var spec = jdbc.sql("UPDATE students SET " + String.join(", ", sets) + " WHERE id = ?");
        for (int i = 0; i < params.size(); i++) {
            spec = spec.param(i + 1, params.get(i));
        }
        return spec.update();
    }

    public List<ParentStudentItem> findLinks(Long parentId, Long studentId) {
        StringBuilder sql = new StringBuilder(
                "SELECT parent_id, student_id, relationship FROM parent_students WHERE 1 = 1"
        );
        List<Object> params = new ArrayList<>();

        if (parentId != null) {
            sql.append(" AND parent_id = ?");
            params.add(parentId);
        }
        if (studentId != null) {
            sql.append(" AND student_id = ?");
            params.add(studentId);
        }
        sql.append(" ORDER BY parent_id, student_id");

        var spec = jdbc.sql(sql.toString());
        for (int i = 0; i < params.size(); i++) {
            spec = spec.param(i + 1, params.get(i));
        }
        return spec.query((rs, row) -> new ParentStudentItem(
                rs.getString("parent_id"),
                rs.getString("student_id"),
                rs.getString("relationship")
        )).list();
    }

    public Optional<ParentStudentItem> findLink(long parentId, long studentId) {
        return jdbc.sql("""
                SELECT parent_id, student_id, relationship
                FROM parent_students
                WHERE parent_id = :parentId AND student_id = :studentId
                """)
                .param("parentId", parentId)
                .param("studentId", studentId)
                .query((rs, row) -> new ParentStudentItem(
                        rs.getString("parent_id"),
                        rs.getString("student_id"),
                        rs.getString("relationship")
                ))
                .optional();
    }

    public void insertLink(long parentId, long studentId, String relationship) {
        jdbc.sql("""
                INSERT INTO parent_students (parent_id, student_id, relationship)
                VALUES (:parentId, :studentId, :relationship)
                """)
                .param("parentId", parentId)
                .param("studentId", studentId)
                .param("relationship", relationship)
                .update();
    }

    public int deleteLink(long parentId, long studentId) {
        return jdbc.sql("DELETE FROM parent_students WHERE parent_id = :parentId AND student_id = :studentId")
                .param("parentId", parentId)
                .param("studentId", studentId)
                .update();
    }
}