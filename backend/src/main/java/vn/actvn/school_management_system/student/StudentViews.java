package vn.actvn.school_management_system.student;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.util.List;

/**
 * Tập DTO trả về cho API phụ huynh, tách khỏi cấu trúc dòng dữ liệu nội bộ.
 *
 * <p><b>Ghi chú:</b> Mọi ID được biểu diễn bằng string theo contract API;
 * các danh sách rỗng dùng {@code []}, không dùng {@code null}.
 */
public final class StudentViews {
    /** Không tạo instance vì lớp chỉ chứa các kiểu DTO. */
    private StudentViews() {}

    /**
     * Thông tin lớp hiện tại của học sinh.
     *
     * @param id ID lớp dạng string
     * @param name tên lớp hiển thị
     * @param classCode mã lớp
     * @param schoolYear khóa học của lớp, không phải năm học mặc định của điểm/thời khóa biểu
     */
    public record ClassView(String id, String name, String classCode, String schoolYear) {}

    /**
     * Hồ sơ một học sinh đã liên kết với phụ huynh.
     *
     * @param id ID học sinh dạng string
     * @param studentCode mã học sinh
     * @param fullName họ tên học sinh
     * @param dateOfBirth ngày sinh dạng {@code YYYY-MM-DD}
     * @param classroom lớp hiện tại, được serialize thành field JSON {@code class}
     */
    public record Student(String id, String studentCode, String fullName, String dateOfBirth,
                          @JsonProperty("class") ClassView classroom) {}

    /**
     * Thông tin môn học lồng trong điểm hoặc tiết học.
     *
     * @param id ID môn dạng string
     * @param name tên môn hiển thị
     */
    public record Subject(String id, String name) {}

    /**
     * Một ô điểm của học sinh theo môn, năm học, kỳ và loại điểm.
     *
     * @param id ID điểm dạng string
     * @param subject môn học tương ứng
     * @param scoreType loại điểm {@code TX1}, {@code TX2}, {@code GK} hoặc {@code CK}
     * @param score điểm số từ 0 đến 10
     * @param term học kỳ {@code HK1} hoặc {@code HK2}
     * @param schoolYear năm học của điểm dạng {@code YYYY-YYYY}
     */
    public record Grade(String id, Subject subject, String scoreType, BigDecimal score,
                        String term, String schoolYear) {}

    /**
     * Một tiết trong thời khóa biểu cố định của lớp.
     *
     * @param weekday thứ trong tuần, từ 2 đến 6
     * @param period số tiết, từ 1 đến 12
     * @param subject môn học của tiết
     * @param room phòng học, có thể {@code null} khi chưa được đặt
     * @param schoolYear năm học của lịch dạng {@code YYYY-YYYY}
     * @param term học kỳ {@code HK1} hoặc {@code HK2}
     */
    public record Lesson(int weekday, int period, Subject subject, String room,
                         String schoolYear, String term) {}

    /**
     * Phần {@code data} của response tra cứu điểm.
     *
     * @param studentId ID học sinh dạng string
     * @param items các điểm khớp bộ lọc, có thể rỗng
     */
    public record Grades(String studentId, List<Grade> items) {}

    /**
     * Phần {@code data} của response tra cứu thời khóa biểu.
     *
     * @param studentId ID học sinh dạng string
     * @param items các tiết học khớp bộ lọc, có thể rỗng
     */
    public record Timetable(String studentId, List<Lesson> items) {}
}
