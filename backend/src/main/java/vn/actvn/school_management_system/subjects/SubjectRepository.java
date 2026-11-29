package vn.actvn.school_management_system.subjects;

import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Tầng truy xuất danh mục {@code subjects} bằng Spring JDBC.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * var subjects = repository.findAll();
 * }</pre>
 *
 * <p><b>Ghi chú:</b> Chỉ đọc dữ liệu; vai trò được kiểm tra tại {@link SubjectController}.
 */
@Repository
public class SubjectRepository {
    /** Client truy vấn cơ sở dữ liệu. */
    private final JdbcClient jdbc;

    /**
     * Khởi tạo repository môn học.
     *
     * @param jdbc client kết nối SQLite do Spring inject
     */
    public SubjectRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Thông tin môn học dùng trong danh mục API.
     *
     * @param id ID môn dạng string
     * @param name tên môn hiển thị
     * @param subjectCode mã môn duy nhất
     */
    public record Subject(String id, String name, String subjectCode) {}

    /**
     * Tra cứu toàn bộ danh mục môn theo thứ tự ổn định.
     *
     * @return danh sách sắp theo mã môn rồi ID; rỗng nếu chưa có môn
     */
    public List<Subject> findAll() {
        return jdbc.sql("SELECT id, name, subject_code FROM subjects ORDER BY subject_code, id")
                .query((rs, row) -> new Subject(rs.getString("id"), rs.getString("name"),
                        rs.getString("subject_code"))).list();
    }
}
