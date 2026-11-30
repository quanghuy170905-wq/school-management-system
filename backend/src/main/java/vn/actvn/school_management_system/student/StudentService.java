package vn.actvn.school_management_system.student;

import java.util.List;
import org.springframework.stereotype.Service;
import vn.actvn.school_management_system.common.util.ApiParameters;
import vn.actvn.school_management_system.student.StudentViews.*;

/**
 * Tầng nghiệp vụ tra cứu học sinh và dữ liệu học tập dành cho phụ huynh.
 *
 * <p><b>Cách dùng:</b>
 * <pre>{@code
 * var grades = studentService.grades(principal.id(), "1", "2024-2025", "HK1", null);
 * }</pre>
 *
 * <p><b>Ghi chú:</b>
 * <ul>
 *   <li>Controller kiểm tra vai trò; {@code parentId} phải lấy từ session.</li>
 *   <li>Service dùng {@link ApiParameters} để validate path/query trước khi truy vấn.</li>
 *   <li>Repository kiểm tra liên kết ngay trong SQL để chống IDOR.</li>
 * </ul>
 */
@Service
public class StudentService {
    /** Repository truy vấn học sinh và dữ liệu trong phạm vi liên kết phụ huynh. */
    private final StudentRepository repository;

    /**
     * Khởi tạo service với repository học sinh.
     *
     * @param repository repository truy cập SQLite
     */
    public StudentService(StudentRepository repository) {
        this.repository = repository;
    }

    /**
     * Liệt kê các học sinh liên kết theo quan hệ {@code PARENT} hoặc {@code GUARDIAN}.
     *
     * @param parentId ID phụ huynh lấy từ session
     * @return danh sách học sinh kèm lớp; không bao giờ {@code null}
     */
    public List<Student> list(long parentId) {
        return repository.findLinked(parentId);
    }

    /**
     * Validate bộ lọc rồi lấy điểm của học sinh thuộc phụ huynh.
     *
     * @param parentId ID phụ huynh lấy từ session
     * @param studentId ID học sinh dạng chuỗi số nguyên dương
     * @param schoolYear năm học {@code YYYY-YYYY}, hoặc {@code null} để lấy tất cả
     * @param term {@code HK1}/{@code HK2}, hoặc {@code null} để lấy tất cả
     * @param subjectId ID môn dạng chuỗi số nguyên dương, hoặc {@code null} để lấy tất cả
     * @return dữ liệu điểm với ID dạng string; {@code items} có thể rỗng
     * @throws vn.actvn.school_management_system.common.exception.AppException với mã
     *         {@code VALIDATION_ERROR} nếu tham số sai, {@code NOT_FOUND} nếu thiếu học sinh/liên kết
     */
    public Grades grades(long parentId, String studentId, String schoolYear, String term, String subjectId) {
        return repository.findGrades(parentId, ApiParameters.id(studentId), ApiParameters.schoolYear(schoolYear),
                ApiParameters.term(term), ApiParameters.optionalId(subjectId));
    }

    /**
     * Validate bộ lọc rồi lấy thời khóa biểu theo lớp của học sinh đã liên kết.
     *
     * <p><b>Ghi chú:</b> Năm học của thời khóa biểu khác với khóa học lưu ở lớp;
     * service không tự suy ra năm học khi client không gửi bộ lọc.
     *
     * @param parentId ID phụ huynh lấy từ session
     * @param studentId ID học sinh dạng chuỗi số nguyên dương
     * @param schoolYear năm học {@code YYYY-YYYY}, hoặc {@code null} để lấy tất cả
     * @param term {@code HK1}/{@code HK2}, hoặc {@code null} để lấy tất cả
     * @return dữ liệu thời khóa biểu; {@code items} có thể rỗng
     * @throws vn.actvn.school_management_system.common.exception.AppException với mã
     *         {@code VALIDATION_ERROR} nếu tham số sai, {@code NOT_FOUND} nếu thiếu học sinh/liên kết
     */
    public Timetable timetable(long parentId, String studentId, String schoolYear, String term) {
        return repository.findTimetable(parentId, ApiParameters.id(studentId),
                ApiParameters.schoolYear(schoolYear), ApiParameters.term(term));
    }
}
