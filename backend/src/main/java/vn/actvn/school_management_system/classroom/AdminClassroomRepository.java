package vn.actvn.school_management_system.classroom;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class AdminClassroomRepository {
    private final JdbcClient jdbc;

    public AdminClassroomRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record ClassItem(String id, String name, String classCode, String schoolYear, String homeroomTeacherId) {}

    public List<ClassItem> findAll(String search) {
        StringBuilder sql = new StringBuilder(
                "SELECT id, name, class_code, school_year, homeroom_teacher_id FROM classes WHERE 1 = 1"
        );
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isBlank()) {
            sql.append(" AND (lower(name) LIKE ? OR lower(class_code) LIKE ?)");
            String kw = "%" + search.trim().toLowerCase() + "%";
            params.add(kw);
            params.add(kw);
        }
        sql.append(" ORDER BY school_year DESC, id DESC");

        var spec = jdbc.sql(sql.toString());
        for (int i = 0; i < params.size(); i++) {
            spec = spec.param(i + 1, params.get(i));
        }
        return spec.query((rs, row) -> new ClassItem(
                rs.getString("id"),
                rs.getString("name"),
                rs.getString("class_code"),
                rs.getString("school_year"),
                rs.getString("homeroom_teacher_id")
        )).list();
    }

    public Optional<ClassItem> findById(long id) {
        return jdbc.sql("""
                SELECT id, name, class_code, school_year, homeroom_teacher_id
                FROM classes WHERE id = :id
                """)
                .param("id", id)
                .query((rs, row) -> new ClassItem(
                        rs.getString("id"),
                        rs.getString("name"),
                        rs.getString("class_code"),
                        rs.getString("school_year"),
                        rs.getString("homeroom_teacher_id")
                ))
                .optional();
    }

    public boolean existsTeacherById(long userId) {
        Integer count = jdbc.sql("SELECT COUNT(1) FROM users WHERE id = :id AND role = 'TEACHER'")
                .param("id", userId)
                .query(Integer.class)
                .single();
        return count != null && count > 0;
    }

    public long insert(String name, String classCode, String schoolYear, long homeroomTeacherId) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.sql("""
                INSERT INTO classes (name, class_code, school_year, homeroom_teacher_id)
                VALUES (:name, :classCode, :schoolYear, :teacherId)
                """)
                .param("name", name)
                .param("classCode", classCode)
                .param("schoolYear", schoolYear)
                .param("teacherId", homeroomTeacherId)
                .update(keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Failed to retrieve generated class ID");
        return key.longValue();
    }

    public int patchClass(long id, String name, String classCode, String schoolYear, Long homeroomTeacherId) {
        List<String> sets = new ArrayList<>();
        List<Object> params = new ArrayList<>();

        if (name != null) { sets.add("name = ?"); params.add(name); }
        if (classCode != null) { sets.add("class_code = ?"); params.add(classCode); }
        if (schoolYear != null) { sets.add("school_year = ?"); params.add(schoolYear); }
        if (homeroomTeacherId != null) { sets.add("homeroom_teacher_id = ?"); params.add(homeroomTeacherId); }
        if (sets.isEmpty()) return 0;

        params.add(id);
        var spec = jdbc.sql("UPDATE classes SET " + String.join(", ", sets) + " WHERE id = ?");
        for (int i = 0; i < params.size(); i++) {
            spec = spec.param(i + 1, params.get(i));
        }
        return spec.update();
    }
}